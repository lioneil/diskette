package domain

import (
	"slices"
	"strings"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/fail"
)

// Team lists the team in team.yml order.
func (s *Service) Team() []api.Member {
	out := make([]api.Member, len(s.cfg.Team))
	for i, m := range s.cfg.Team {
		out[i] = api.Member(m)
	}
	return out
}

// AddMember adds a person, or an agent when Kind is "agent", to the team. The name defaults to the handle.
func (s *Service) AddMember(m api.Member) (api.Member, error) {
	if m.Name == "" {
		m.Name = m.Handle
	}
	err := s.mutate(func() error { return s.cfg.AddMember(config.Member(m)) })
	return m, err
}

// As returns a service that acts as handle, which must be on the team, whatever local.yml and git say: it is the
// reporter of the tickets the copy creates, the author of its comments and me in its queries. The copy shares the
// index, so close only the service it came from.
func (s *Service) As(handle string) (*Service, error) {
	if err := s.checkHandle(handle); err != nil {
		return nil, err
	}
	acting := *s
	acting.as = handle
	return &acting, nil
}

// Me is who this service acts as: the handle As was given, else the handle in local.yml, else the team member whose
// email is git's user.email, else the team member whose name is git's user.name, else a handle made from the part of
// git's user.email before the @, else from git's user.name, else from the operating system login. An identity from
// git or the login is never written to team.yml or local.yml.
func (s *Service) Me() (api.Me, error) {
	if s.as != "" {
		return api.Me{Member: s.member(s.as), Source: "as"}, nil
	}
	l, err := s.cfg.ReadLocal()
	if err != nil {
		return api.Me{}, err
	}
	if l.Handle != "" {
		if err := s.checkHandle(l.Handle); err != nil {
			return api.Me{}, err
		}
		return api.Me{Member: s.member(l.Handle), Source: "set"}, nil
	}
	email, name := s.GitEmail(), s.GitName()
	if email != "" {
		for _, m := range s.cfg.Team {
			if strings.EqualFold(m.Email, email) {
				return api.Me{Member: api.Member(m), Source: "team"}, nil
			}
		}
	}
	if name != "" {
		for _, m := range s.cfg.Team {
			if strings.EqualFold(m.Name, name) {
				return api.Me{Member: api.Member(m), Source: "team"}, nil
			}
		}
	}
	local, _, _ := strings.Cut(email, "@")
	handle := config.HandleFrom(local)
	if handle == "" {
		handle = config.HandleFrom(name)
	}
	if handle != "" {
		if slices.Contains(s.cfg.Handles(), handle) {
			return api.Me{Member: s.member(handle), Source: "git"}, nil
		}
		if name == "" {
			name = handle
		}
		return api.Me{Member: api.Member{Handle: handle, Name: name}, Source: "git"}, nil
	}
	login, full := s.MachineUser()
	if handle := config.HandleFrom(login); handle != "" {
		if slices.Contains(s.cfg.Handles(), handle) {
			return api.Me{Member: s.member(handle), Source: "machine"}, nil
		}
		if full == "" {
			full = handle
		}
		return api.Me{Member: api.Member{Handle: handle, Name: full}, Source: "machine"}, nil
	}
	hint := "run diskette whoami HANDLE"
	if len(s.cfg.Team) == 0 {
		hint = "run diskette team add HANDLE"
	}
	return api.Me{}, fail.New(fail.Validation, "no handle for this clone", hint)
}

// SetMe records in local.yml that this clone acts as handle.
func (s *Service) SetMe(handle string) (api.Me, error) {
	if err := s.checkHandle(handle); err != nil {
		return api.Me{}, err
	}
	err := s.mutate(func() error { return s.cfg.WriteLocal(config.Local{Handle: handle}) })
	if err != nil {
		return api.Me{}, err
	}
	return api.Me{Member: s.member(handle), Source: "set"}, nil
}

func (s *Service) member(handle string) api.Member {
	for _, m := range s.cfg.Team {
		if m.Handle == handle {
			return api.Member(m)
		}
	}
	return api.Member{Handle: handle}
}
