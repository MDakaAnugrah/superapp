const fs = require('fs');

// Read the current file
const content = fs.readFileSync('frontend/src/data/test.js', 'utf-8');

// Extract the CRI-MGS-2601 section
const lines = content.split('\n');

// Find the start of CRI-MGS-2601-0001
let startIdx = -1;
for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("'CRI-MGS-2601-0001'")) {
        startIdx = i;
        break;
    }
}

// Extract all CRI-MGS-2601 entries
const cri2601Entries = [];
let currentIdx = startIdx;
while (currentIdx < lines.length && lines[currentIdx].includes("CRI-MGS-2601")) {
    cri2601Entries.push(lines[currentIdx]);
    currentIdx++;
}

console.log("Found " + cri2601Entries.length + " CRI-MGS-2601 entries");

// Parse and renumber the entries starting from 01014
const newEntries = cri2601Entries.map((line, idx) => {
    const num = 1014 + idx;
    const numStr = String(num).padStart(5, '0');
    
    // Replace the ID
    let newLine = line.replace(/CRI-MGS-2601-\d+/g, `CRI-MGS-2601-${numStr}`);
    newLine = newLine.replace(/EIRI-MGS-2601-\d+/, `EIRI-MGS-2601-${numStr}`);
    
    // Extract all timestamp patterns
    const timeMatches = newLine.match(/'(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})'/g);
    
    if (timeMatches && timeMatches.length >= 3) {
        // Column order: cek_out, cek_in, tgl_actual, tgl_estimate, tgl
        // timeMatches[0] = cek_out
        // timeMatches[1] = cek_in
        // timeMatches[2] = tgl_actual
        
        const cekOutStr = timeMatches[0].slice(1, -1);
        const cekOutDate = new Date(cekOutStr);
        
        // cek_in is 10 minutes before cek_out
        const cekInDate = new Date(cekOutDate.getTime() - 10 * 60000);
        
        // tgl_actual is 10 minutes before cek_in
        const tglActualDate = new Date(cekInDate.getTime() - 10 * 60000);
        
        const format = (d) => {
            return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
        };
        
        const cekOutFormatted = format(cekOutDate);
        const cekInFormatted = format(cekInDate);
        const tglActualFormatted = format(tglActualDate);
        
        // Get original values to replace
        const cekOutOriginal = cekOutStr;
        const cekInOriginal = timeMatches[1].slice(1, -1);
        const tglActualOriginal = timeMatches[2].slice(1, -1);
        
        // Do replacements carefully - replace from right to left in the string to avoid position shifts
        // This is a safer approach using split and rejoin
        let parts = newLine.split("'");
        let replacementCount = 0;
        
        for (let i = 0; i < parts.length; i++) {
            if (replacementCount === 0 && parts[i] === cekOutOriginal) {
                parts[i] = cekOutFormatted;
                replacementCount++;
            } else if (replacementCount === 1 && parts[i] === cekInOriginal) {
                parts[i] = cekInFormatted;
                replacementCount++;
            } else if (replacementCount === 2 && parts[i] === tglActualOriginal) {
                parts[i] = tglActualFormatted;
                replacementCount++;
            }
        }
        
        newLine = parts.join("'");
    }
    
    return newLine;
});

// Create the output: keep everything before CRI-MGS-2601-0001, add new entries, keep the rest
const beforeCRI = lines.slice(0, startIdx).join('\n');
const afterCRI = lines.slice(startIdx + cri2601Entries.length).join('\n');

const output = beforeCRI + '\n' + newEntries.join('\n') + '\n' + afterCRI;

// Write the new file
fs.writeFileSync('frontend/src/data/test_new.js', output, 'utf-8');

console.log("Generated new file: frontend/src/data/test_new.js");
console.log("Sample entry:");
console.log(newEntries[0]);
console.log("\nTotal entries: " + newEntries.length);
