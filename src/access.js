// Display modes belong to a tab. They are never part of the saved home.
// Keep an allowlist so a new editor command cannot run in View by accident.
const viewing = new Set([
  'viewMode',
  'editMode',
  'room',
  'location',
  'settings',
  'save',
  'shareView',
  'capture',
  'help',
  'close',
  '3d',
  '2d',
  'walk',
  'leave',
  'jump',
  'quiet',
  'recenter',
  'pace',
  'minimap',
  'walkHelp',
  'select',
  'pan',
  'measure',
  'dimensions',
  'measurements',
  'plus',
  'minus',
  'angle',
  'reset',
  'wall',
  'walls',
  'labels',
  'decor',
  'info',
  'tour',
  'ideas',
  'products',
  'tryProduct',
  'stopProduct',
  'backProducts',
  'bedding',
  'liftStorage',
  'slideDoor',
  'closetDrawers',
  'roomDesign',
])
export function createAccess(state, initialDimensions) {
  let editing = false
  const options = {
    view: { labels: true, pins: false, dimensions: false },
    edit: { labels: false, pins: true, dimensions: initialDimensions },
  }
  Object.assign(state, options.view)
  return {
    get editing() {
      return editing
    },
    allows(command) {
      return editing || viewing.has(command)
    },
    allowsPreview(command) {
      return command === 'applyProduct'
        ? editing
        : viewing.has(command) &&
            ![
              'products',
              'tryProduct',
              'ideas',
              'save',
              'shareView',
              'settings',
              'info',
              'tour',
              'roomDesign',
            ].includes(command)
    },
    switchTo(next) {
      if (next === editing) return
      const { labels, dimensions, pins } = state
      options[editing ? 'edit' : 'view'] = { labels, dimensions, pins }
      editing = next
      Object.assign(state, options[editing ? 'edit' : 'view'])
      state.selected = null
    },
  }
}
