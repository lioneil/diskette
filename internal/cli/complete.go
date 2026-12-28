package cli

import (
	"os"
	"slices"
	"strings"
	"time"

	"github.com/spf13/cobra"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/config"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/index"
	"github.com/lioneil/diskette/internal/store"
)

// The values Tab offers. Every function here is silent: one that cannot read the project offers nothing, since an
// error printed in the middle of a command line would only be in the way. None refreshes an index that lists a ticket,
// takes the repo lock or writes a ticket, sprint or config file.

// listed is the directive of every list of values: no file names beside them, and the order they are given in.
const listed = cobra.ShellCompDirectiveNoFileComp | cobra.ShellCompDirectiveKeepOrder

// choice is one value Tab offers and what the shell shows beside it.
type choice struct{ value, about string }

// nothing offers no value and no file names.
func nothing() ([]cobra.Completion, cobra.ShellCompDirective) {
	return nil, cobra.ShellCompDirectiveNoFileComp
}

// offer lists the choices that start with typed.
func offer(typed string, choices []choice) ([]cobra.Completion, cobra.ShellCompDirective) {
	var out []cobra.Completion
	for _, c := range choices {
		if strings.HasPrefix(c.value, typed) {
			out = append(out, cobra.CompletionWithDesc(c.value, c.about))
		}
	}
	return out, listed
}

// plain is a choice for each value, with nothing beside it.
func plain(values []string) []choice {
	out := make([]choice, len(values))
	for i, v := range values {
		out[i] = choice{value: v}
	}
	return out
}

// projectConfig loads the config of the project that contains the working directory, or the folder -C names. c is the
// command Tab completes.
func projectConfig(c *cobra.Command) (*config.Config, error) {
	// Completion runs no PersistentPreRunE that sees the flags.
	if err := enterFolders(completionFolders(c)); err != nil {
		return nil, err
	}
	wd, err := os.Getwd()
	if err != nil {
		return nil, err
	}
	return config.Find(wd)
}

// fromConfig completes with values the config holds, so it works while the index cannot be opened.
func fromConfig(values func(cfg *config.Config) []choice) cobra.CompletionFunc {
	return func(c *cobra.Command, _ []string, toComplete string) ([]cobra.Completion, cobra.ShellCompDirective) {
		cfg, err := projectConfig(c)
		if err != nil {
			return nothing()
		}
		return offer(toComplete, values(cfg))
	}
}

// fromService completes with values read through the project's service, which it opens without waiting for another
// process and closes before it returns. args are the arguments already on the command line.
func fromService(values func(s *domain.Service, args []string, typed string) ([]choice, error)) cobra.CompletionFunc {
	return func(c *cobra.Command, args []string, toComplete string) ([]cobra.Completion, cobra.ShellCompDirective) {
		cfg, err := projectConfig(c)
		if err != nil {
			return nothing()
		}
		s, err := domain.OpenBriefly(cfg)
		if err != nil {
			return nothing()
		}
		defer s.Close()
		choices, err := values(s, args, toComplete)
		if err != nil {
			return nothing()
		}
		return offer(toComplete, choices)
	}
}

// positional completes each argument with the function at its place, and offers nothing past the last one.
func positional(fns ...cobra.CompletionFunc) cobra.CompletionFunc {
	return func(c *cobra.Command, args []string, toComplete string) ([]cobra.Completion, cobra.ShellCompDirective) {
		if len(args) >= len(fns) {
			return nothing()
		}
		return fns[len(args)](c, args, toComplete)
	}
}

// completeFlag has f complete the value of c's flag name. It panics on the error, which a misspelled name causes.
func completeFlag(c *cobra.Command, name string, f cobra.CompletionFunc) {
	if err := c.RegisterFlagCompletionFunc(name, f); err != nil {
		panic(err)
	}
}

// completeTicketFields completes the flags new and edit share.
func completeTicketFields(c *cobra.Command) {
	completeFlag(c, "type", completeType)
	completeFlag(c, "priority", completePriority)
	completeFlag(c, "assignee", completeHandle)
	completeFlag(c, "parent", completeEpic)
	completeFlag(c, "sprint", completeOpenSprint)
	completeFlag(c, "label", completeLabel)
}

var (
	completeColumn = fromConfig(func(cfg *config.Config) []choice { return plain(cfg.Workflow.Columns) })
	completeType   = fromConfig(func(cfg *config.Config) []choice { return plain(cfg.Types) })
	completeKey    = fromConfig(func(cfg *config.Config) []choice { return plain(cfg.Keys()) })
	completeHandle = fromConfig(handles)

	completePriority = fromConfig(func(*config.Config) []choice { return plain(domain.Priorities) })
	completeLinkKind = fromConfig(func(*config.Config) []choice { return plain(store.LinkKinds) })
)

// handles are the team's handles with their names.
func handles(cfg *config.Config) []choice {
	out := make([]choice, len(cfg.Team))
	for i, m := range cfg.Team {
		out[i] = choice{m.Handle, m.Name}
	}
	return out
}

// indexed lists every ticket in the index, building the index first when it lists none, as in a fresh clone.
func indexed(s *domain.Service) ([]api.Ticket, error) {
	all, err := s.List(index.Query{All: true})
	if err != nil || len(all) > 0 {
		return all, err
	}
	if _, err := s.RefreshIndex(); err != nil {
		return nil, err
	}
	return s.List(index.Query{All: true})
}

// pick returns the open tickets whose codes start with typed, or, when there are none, the resolved and hidden ones
// that do. A code already on the command line is left out.
func pick(cfg *config.Config, tickets []api.Ticket, used []string, typed string, keep func(api.Ticket) bool) []api.Ticket {
	var open, rest []api.Ticket
	for _, t := range tickets {
		if !strings.HasPrefix(t.Code, typed) || slices.Contains(used, t.Code) || !keep(t) {
			continue
		}
		if cfg.IsResolved(t.Column) || cfg.IsHidden(t.Column) {
			rest = append(rest, t)
		} else {
			open = append(open, t)
		}
	}
	if len(open) > 0 {
		return open
	}
	return rest
}

// codes is a choice for each ticket, with its title beside the code.
func codes(tickets []api.Ticket) []choice {
	out := make([]choice, len(tickets))
	for i, t := range tickets {
		out[i] = choice{t.Code, t.Title}
	}
	return out
}

// completeTickets completes the codes of the tickets keep accepts.
func completeTickets(keep func(api.Ticket) bool) cobra.CompletionFunc {
	return fromService(func(s *domain.Service, args []string, typed string) ([]choice, error) {
		all, err := indexed(s)
		if err != nil {
			return nil, err
		}
		return codes(pick(s.Config(), all, args, typed, keep)), nil
	})
}

var (
	completeTicket = completeTickets(func(api.Ticket) bool { return true })
	completeEpic   = completeTickets(func(t api.Ticket) bool { return t.Type == "epic" })
)

// completeRenumber completes the code renumber takes. It also takes the path of a ticket file, so the shell offers
// files once no code matches. A listing that failed stays silent.
func completeRenumber(c *cobra.Command, args []string, toComplete string) ([]cobra.Completion, cobra.ShellCompDirective) {
	if len(args) > 0 {
		return nothing()
	}
	out, directive := completeTicket(c, args, toComplete)
	if len(out) == 0 && directive == listed {
		return nil, cobra.ShellCompDirectiveDefault
	}
	return out, directive
}

var completeLabel = fromService(labels)

// labels are the labels of every ticket, sorted, each once.
func labels(s *domain.Service, _ []string, _ string) ([]choice, error) {
	all, err := indexed(s)
	if err != nil {
		return nil, err
	}
	var names []string
	for _, t := range all {
		names = append(names, t.Labels...)
	}
	slices.Sort(names)
	return plain(slices.Compact(names)), nil
}

// completeDocKind offers spec, plan and every other kind of document a ticket in the project has.
var completeDocKind = fromService(func(s *domain.Service, _ []string, _ string) ([]choice, error) {
	// DocKinds reads the folders the index lists, so an empty index is built first.
	if _, err := indexed(s); err != nil {
		return nil, err
	}
	// DocKinds fails when a ticket folder has moved since the last refresh, and spec and plan are offered even then.
	used, _ := s.DocKinds()
	kinds := []string{"spec", "plan"}
	for _, kind := range used {
		if !slices.Contains(kinds, kind) {
			kinds = append(kinds, kind)
		}
	}
	return plain(kinds), nil
})

// completePage completes a wiki page, with its title beside it.
var completePage = fromService(func(s *domain.Service, _ []string, _ string) ([]choice, error) {
	pages, err := s.WikiPages()
	if err != nil {
		return nil, err
	}
	out := make([]choice, len(pages))
	for i, p := range pages {
		out[i] = choice{p.Path, p.Title}
	}
	return out, nil
})

// sprintChoices are the sprints in one of states, with current first when they include the active sprint and one is
// active.
func sprintChoices(s *domain.Service, states []string) ([]choice, error) {
	all, err := s.SprintList()
	if err != nil {
		return nil, err
	}
	var out []choice
	active := slices.IndexFunc(all, func(sp api.Sprint) bool { return sp.State == "active" })
	if active >= 0 && slices.Contains(states, "active") {
		out = append(out, choice{"current", all[active].Code + " " + all[active].Name})
	}
	for _, sp := range all {
		if slices.Contains(states, sp.State) {
			out = append(out, choice{sp.Code, sp.Name})
		}
	}
	return out, nil
}

// completeSprints completes a sprint in one of states.
func completeSprints(states ...string) cobra.CompletionFunc {
	return fromService(func(s *domain.Service, _ []string, _ string) ([]choice, error) {
		return sprintChoices(s, states)
	})
}

var (
	completePlannedSprint = completeSprints("planned")
	completeActiveSprint  = completeSprints("active")
	completeOpenSprint    = completeSprints("active", "planned")
	completeAnySprint     = completeSprints("active", "planned", "closed")
)

var completeNonEpic = completeTickets(func(t api.Ticket) bool { return t.Type != "epic" })

// completeSprintAdd completes the sprint, then a ticket that can join it for every later argument.
func completeSprintAdd(c *cobra.Command, args []string, toComplete string) ([]cobra.Completion, cobra.ShellCompDirective) {
	if len(args) == 0 {
		return completeOpenSprint(c, args, toComplete)
	}
	return completeNonEpic(c, args, toComplete)
}

// completeSprintRemove completes the tickets in a sprint that is not closed.
var completeSprintRemove = fromService(func(s *domain.Service, args []string, typed string) ([]choice, error) {
	sprints, err := s.SprintList()
	if err != nil {
		return nil, err
	}
	open := map[string]bool{}
	for _, sp := range sprints {
		open[sp.Code] = sp.State != "closed"
	}
	all, err := indexed(s)
	if err != nil {
		return nil, err
	}
	return codes(pick(s.Config(), all, args, typed, func(t api.Ticket) bool { return open[t.Sprint] })), nil
})

var (
	completeQueryKey = fromConfig(func(*config.Config) []choice {
		out := make([]choice, len(index.QueryKeys))
		for i, key := range index.QueryKeys {
			out[i] = choice{value: key + "="}
		}
		return out
	})
	completeQueryAssignee = fromConfig(func(cfg *config.Config) []choice {
		return append(handles(cfg), choice{"me", "the handle diskette whoami prints"})
	})
	completeQuerySprint = fromService(func(s *domain.Service, _ []string, _ string) ([]choice, error) {
		out, err := sprintChoices(s, []string{"active", "planned", "closed"})
		if err != nil {
			return nil, err
		}
		at := 0
		if len(out) > 0 && out[0].value == "current" {
			at = 1
		}
		return slices.Insert(out, at, choice{"none", "no sprint"}), nil
	})
)

// completeQueryDue offers overdue, none and every due date in use, sorted, each once.
var completeQueryDue = fromService(func(s *domain.Service, _ []string, _ string) ([]choice, error) {
	all, err := indexed(s)
	if err != nil {
		return nil, err
	}
	var days []string
	for _, t := range all {
		if _, err := time.Parse(time.DateOnly, t.Due); err == nil {
			days = append(days, t.Due)
		}
	}
	slices.Sort(days)
	out := []choice{{index.DueOverdue, "past their due date"}, {"none", "no due date"}}
	return append(out, plain(slices.Compact(days))...), nil
})

// completeQuery completes a term of list: a query key and =, then after them a value of that key.
func completeQuery(c *cobra.Command, args []string, toComplete string) ([]cobra.Completion, cobra.ShellCompDirective) {
	key, typed, ok := strings.Cut(toComplete, "=")
	if !ok {
		out, directive := completeQueryKey(c, args, toComplete)
		if directive == listed {
			// The value follows the = with no space between them.
			directive |= cobra.ShellCompDirectiveNoSpace
		}
		return out, directive
	}
	var values cobra.CompletionFunc
	switch key {
	case "status", "column":
		values = completeColumn
	case "type":
		values = completeType
	case "priority":
		values = completePriority
	case "assignee":
		values = completeQueryAssignee
	case "label":
		values = completeLabel
	case "sprint":
		values = completeQuerySprint
	case "due":
		values = completeQueryDue
	default:
		return nothing()
	}
	out, directive := values(c, args, typed)
	// The shells match a value against the whole word, key included.
	for i := range out {
		out[i] = key + "=" + out[i]
	}
	return out, directive
}

// completeFolder has the shell offer folder names.
func completeFolder(*cobra.Command, []string, string) ([]cobra.Completion, cobra.ShellCompDirective) {
	return nil, cobra.ShellCompDirectiveFilterDirs
}

// completeFile has the shell offer file names.
func completeFile(*cobra.Command, []string, string) ([]cobra.Completion, cobra.ShellCompDirective) {
	return nil, cobra.ShellCompDirectiveDefault
}
