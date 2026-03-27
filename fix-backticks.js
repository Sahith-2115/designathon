const fs = require('fs')
const path = 'C:/designathon/frontend/src/app/dashboard/negotiate/page.tsx'
let d = fs.readFileSync(path, 'utf8')
d = d.replace(/\\`/g, '`')
fs.writeFileSync(path, d)
