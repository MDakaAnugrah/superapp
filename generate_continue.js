const fs = require('fs');

// Read the test.js file to get a template entry
const content = fs.readFileSync('frontend/src/data/test.js', 'utf-8');
const lines = content.split('\n');

// Find an entry from CRI-MGS-2601-01017 to use as template
let templateLine = null;
for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("'CRI-MGS-2601-0017'")) {
        templateLine = lines[i];
        break;
    }
}

if (!templateLine) {
    console.error("Template entry not found");
    process.exit(1);
}

console.log("Template found:");
console.log(templateLine);

// Generate 91 new entries from 01108 to 01198
const newEntries = [];
let startDate = new Date('2026-01-20 08:00:00');

for (let idx = 0; idx < 91; idx++) {
    const num = 1108 + idx;
    const numStr = String(num).padStart(5, '0');
    
    // Copy template and replace CRI number only
    let newLine = templateLine.replace(/CRI-MGS-2601-\d+/g, `CRI-MGS-2601-${numStr}`);
    
    // Update timestamps - increment by roughly 10 minutes per entry
    const cekOutDate = new Date(startDate.getTime() + (idx * 10 * 60000));
    const cekInDate = new Date(cekOutDate.getTime() - 10 * 60000);
    const tglActualDate = new Date(cekInDate.getTime() - 10 * 60000);
    
    const format = (d) => {
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
    };
    
    // Extract timestamps from template
    const timeMatches = templateLine.match(/'(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})'/g);
    if (timeMatches && timeMatches.length >= 3) {
        const oldCekOut = timeMatches[0].slice(1, -1);
        const oldCekIn = timeMatches[1].slice(1, -1);
        const oldTglActual = timeMatches[2].slice(1, -1);
        
        const cekOutFormatted = format(cekOutDate);
        const cekInFormatted = format(cekInDate);
        const tglActualFormatted = format(tglActualDate);
        
        // Replace timestamps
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
    
    // Parse line to SQL format
    const match = newLine.match(/\('([^']+)',\s*'([^']+)'\s*,'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*(\d+)\)/);
    
    if (match) {
        const [, id, eir, contr, isocode, owner, size, cek_out, cek_in, tgl_actual, tgl_estimate, tgl, cond, grade, maxgross, transaksi, depo, blok, lolo, aktif] = match;
        
        const sqlStmt = `INSERT INTO tbl_cro (id, eir, contr, isocode, owner, size, cek_out, cek_in, tgl_actual, tgl_estimate, tgl, cond, grade, maxgross, transaksi, depo, blok, lolo, aktif) VALUES ('${id}', '${eir}', '${contr}', '${isocode}', '${owner}', '${size}', '${cek_out}', '${cek_in}', '${tgl_actual}', '${tgl_estimate}', '${tgl}', '${cond}', '${grade}', '${maxgross}', '${transaksi}', '${depo}', '${blok}', '${lolo}', ${aktif});`;
        
        newEntries.push(sqlStmt);
    }
}

// Write to SQL file
const sqlOutput = newEntries.join('\n');
fs.writeFileSync('frontend/src/data/continue_data.sql', sqlOutput, 'utf-8');

console.log("\n✓ Generated " + newEntries.length + " new entries");
console.log("✓ Output saved to: frontend/src/data/continue_data.sql");
console.log("\nFirst 3 entries:");
newEntries.slice(0, 3).forEach(stmt => console.log(stmt + "\n"));
