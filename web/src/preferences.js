// Every key the board keeps in this browser's storage. The page head script in index.html spells the theme keys
// itself, because it runs before the app loads.
export const PREFERENCES = Object.freeze({
  // system (absent), light, dark, retro-light or retro-dark
  theme: 'diskette.theme',
  // where an earlier version kept the theme, read once and moved to theme
  oldTheme: 'dk-theme',
  // the board's filters and sort
  boardView: 'diskette.board.view',
  // the collapsed lanes, by project folder
  lanes: 'diskette.board.lanes',
  // each lane's own sort, by project folder
  laneSorts: 'diskette.board.lane-sorts',
  // whether the board's lanes show epic cards: true or false
  boardEpics: 'diskette.board.epics',
  // whether the sidebar is shown beside the board
  sidebar: 'diskette.sidebar',
  // the tickets opened most recently
  recent: 'diskette.recent',
  // the ticket drawer's width
  drawerWidth: 'diskette.drawer.width',
  // the empty reading margin to the right of the ticket drawer
  drawerMargin: 'diskette.drawer.margin',
  // the document drawer's width, between the ticket drawer and the reading margin
  drawerDocument: 'diskette.drawer.document',
  // the drawer sections the viewer collapsed, by project folder
  drawerCollapsed: 'diskette.drawer.collapsed',
  // the order of the comments in the ticket drawer: newest or oldest
  commentOrder: 'diskette.comments.order',
  // the Planning page's filters and sort
  planningView: 'diskette.planning.view',
  // the groups the viewer collapsed or expanded on the Planning page, by project folder
  planningCollapsed: 'diskette.planning.collapsed',
  // whether the Closed sprints toggle on the Planning page is open
  planningClosed: 'diskette.planning.closed',
  // whether the Epics card's Done heading on the Planning page is open, by project folder
  planningEpics: 'diskette.planning.epics',
  // the Tickets page's filters, sort and Show archived switch
  ticketsView: 'diskette.tickets.view',
  // the folders collapsed in the wiki's page tree, by project folder
  wikiCollapsed: 'diskette.wiki.collapsed',
  // whether the Backlinks section under a wiki page is open, by project folder
  wikiBacklinks: 'diskette.wiki.backlinks',
  // the newest release whose news was opened in Settings
  newsSeen: 'diskette.news.seen',
});
