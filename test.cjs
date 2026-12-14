const assert = require('node:assert/strict')
const { nodes } = require('./workflow.json')
const run = (name, data, previous = {}) => {
  const code = nodes.find(n => n.name === name).parameters.jsCode
  const input = { all: () => data.map(json => ({ json })), first: () => ({ json: data[0] }) }
  return new Function('$input', '$', code)(input, key => ({ first: () => ({ json: previous[key] }) }))[0].json
}
function check(Complaint, text, scores) {
  const docs = scores.map((score, i) => ({score, document: {pageContent: 'Passage ' + i, metadata: {}}}))
  const context = run('combine chunks', docs, {'Edit Fields': {Complaint}})
  assert.equal(context.totalChunks, scores.length)
  const answer = run('add sources', [{text}], {'combine chunks': context})
  return run('confidence scoring', [answer])
}
const high = check('Shipping times', 'See [1] and [1]', [0.75])
assert.equal(high.totalCitations, 1)
assert.equal(high.decision, 'AUTO_REPLY')
assert.equal(check('Shipping', 'See [1]', [0.74]).needsHuman, true)
assert.equal(check('Shipping', 'See [9]', [0.95]).citationValid, false)
assert.equal(check('Shipping', 'No sources', []).confidenceScore, 0)
assert.equal(check('Refund', 'See [1]', [0.95]).needsHuman, true)
const mixed = check('Shipping', 'See [1] and [2]', [0.9, 0.4])
assert.equal(mixed.confidenceScore, 0.4)
assert.equal(mixed.needsHuman, true)
console.log('Passed 6 sample cases for the JavaScript nodes. The n8n IF node is outside these tests.')
