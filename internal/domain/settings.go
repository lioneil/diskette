package domain

import (
	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/lock"
)

// SettingsEdit names the project settings a change sets; a nil field is left as it is.
type SettingsEdit struct {
	Sprints *bool
}

// Settings returns the project's settings as config.yml holds them.
func (s *Service) Settings() (api.Settings, error) {
	on, err := config.ReadSprints(s.cfg.Dir)
	if err != nil {
		return api.Settings{}, err
	}
	return api.Settings{Sprints: on}, nil
}

// SetSettings applies e holding the repo lock and returns the settings after it. It writes no ticket or sprint file.
func (s *Service) SetSettings(e SettingsEdit) (api.Settings, error) {
	if e.Sprints == nil {
		return s.Settings()
	}
	l, err := lock.Acquire(s.cfg.StateDir())
	if err != nil {
		return api.Settings{}, err
	}
	defer l.Release()
	if err := config.SetSprints(s.cfg.Dir, *e.Sprints); err != nil {
		return api.Settings{}, err
	}
	return s.Settings()
}
