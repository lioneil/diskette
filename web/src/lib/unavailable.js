// Stands in for the packages Mermaid loads only for its heaviest diagrams. The board leaves them out of the build,
// so a diagram that needs one fails when its code loads and the Markdown component shows its source instead.
throw new Error('This diagram type is not available in the board.')

export default undefined
