// A minimal stand-in for Gemini's generateContent: answers every request with one recipe and logs what it was asked.
// A caption that mentions PIE gets a recipe whose ingredients are divided into Crust and Filling.
// Usage: node tests/mock-gemini-min.mjs [port]
import http from 'node:http'
const PORT = Number(process.argv[2] || 4011)
const base = { is_recipe: true, title: 'Mock Dish', description: 'd', steps: ['Mix.', 'Bake.'], prep_minutes: 10, cook_minutes: 30, servings: 8, category_names: [] }
const plain = { ...base, ingredients: [{ quantity: '2 cups', name: 'flour' }, { quantity: '1', name: 'egg' }] }
const parts = { ...base, title: 'Apple Pie', ingredients: [
  { quantity: '1 1/2 cups', name: 'flour', group: 'Crust' }, { quantity: '1/2 cup', name: 'butter', group: 'Crust' }, { quantity: '3 tbsp', name: 'cold water', group: 'Crust' },
  { quantity: '4', name: 'apples', group: 'Filling' }, { quantity: '1/2 cup', name: 'sugar', group: 'Filling' }, { quantity: '1 tsp', name: 'cinnamon', group: 'Filling' }, { quantity: '1 tbsp', name: 'lemon juice', group: 'Filling' }, { quantity: '2 tbsp', name: 'butter', group: 'Filling' },
] }
const requests = []
http.createServer((q, r) => {
  let b = ''
  q.on('data', (c) => (b += c))
  q.on('end', () => {
    if (q.url === '/__requests') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(requests)) }
    let body = {}
    try { body = JSON.parse(b) } catch {}
    requests.push({ url: q.url, body })
    const text = JSON.stringify(body)
    const out = /PIE/.test(text) ? parts : plain
    r.writeHead(200, { 'content-type': 'application/json' })
    r.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(out) }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 } }))
  })
}).listen(PORT, () => console.log('mock gemini on ' + PORT))
