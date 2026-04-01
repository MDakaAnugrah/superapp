const fs = require('fs');

// Read test.js
const content = fs.readFileSync('frontend/src/data/test.js', 'utf-8');
const lines = content.split('\n');

// Find template entry (use one of the existing CRI-MGS-2601-01017 entries)
let templateLine = null;
for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].includes("'CRI-MGS-2601-01017'")) {
        templateLine = lines[i];
        break;
    }
}

console.log("Template found:", templateLine.substring(0, 100) + "...");

// Generate 91 new entries (01108 to 01198)
const newEntries = [];
let startDate = new Date('2026-01-20 09:00:00');

for (let idx = 0; idx < 91; idx++) {
    const num = 1108 + idx;
    const numStr = String(num).padStart(5, '0');
    
    // Copy template and replace CRI number only
    let newLine = templateLine.replace(/CRI-MGS-2601-\d+/g, `CRI-MGS-2601-${numStr}`);
    
    // Update timestamps
    const cekOutDate = new Date(startDate.getTime() + (idx * 10 * 60000));
    const cekInDate = new Date(cekOutDate.getTime() - 10 * 60000);
    const tglActualDate = new Date(cekInDate.getTime() - 10 * 60000);
    
    const format = (d) => {
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
    };
    
    // Replace timestamps in template
    const timeMatches = templateLine.match(/'(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})'/g);
    if (timeMatches && timeMatches.length >= 3) {
        const oldCekOut = timeMatches[0].slice(1, -1);
        const oldCekIn = timeMatches[1].slice(1, -1);
        const oldTglActual = timeMatches[2].slice(1, -1);
        
        const cekOutFormatted = format(cekOutDate);
        const cekInFormatted = format(cekInDate);
        const tglActualFormatted = format(tglActualDate);
        
        // Replace timestamps carefully
        let parts = newLine.split("'");
        let replacementCount = 0;
        
        for (let i = 0; i < parts.length; i++) {
            if (replacementCount === 0 && parts[i] === oldCekOut) {
                parts[i] = cekOutFormatted;
                replacementCount++;
            } else if (replacementCount === 1 && parts[i] === oldCekIn) {
                parts[i] = cekInFormatted;
                replacementCount++;
            } else if (replacementCount === 2 && parts[i] === oldTglActual) {
                parts[i] = tglActualFormatted;
                replacementCount++;
            }
        }
        
        newLine = parts.join("'");
    }
    
    newEntries.push(newLine);
}

console.log("Generated " + newEntries.length + " entries");

// Find the last line and remove the ;
let allLines = lines.slice();
let lastIdx = allLines.length - 1;

// Remove empty lines at end
while (lastIdx >= 0 && allLines[lastIdx].trim() === '') {
    lastIdx--;
}

// Replace last line - remove ; and add ,
allLines[lastIdx] = allLines[lastIdx].replace(/;$/, ',');

// Add new entries
allLines.push(...newEntries);

// Write back
fs.writeFileSync('frontend/src/data/test.js', allLines.join('\n'), 'utf-8');

console.log("\n✓ Successfully added 91 entries to test.js");
console.log("✓ Entries range: CRI-MGS-2601-01108 to CRI-MGS-2601-01198");
console.log("\nFirst new entry:");
console.log(newEntries[0]);
console.log("\nLast new entry:");
console.log(newEntries[newEntries.length - 1]);
