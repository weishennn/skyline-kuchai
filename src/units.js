// The editor, saved layouts, and fit checks always use centimetres.
// Convert only for display. A foot is exactly 30.48 cm.
export const feet = (cm) => (cm / 30.48).toFixed(2)
export const centimetres = (cm) => String(Math.round(cm * 10) / 10)
export const metric = (lengths) => lengths.map(centimetres).join(' × ') + ' cm'
export const imperial = (lengths) => lengths.map(feet).join(' × ') + ' ft'
export const sizeLabel = (lengths) => metric(lengths) + ' · ' + imperial(lengths)
export const lengthLabel = (cm) => sizeLabel([cm])
