const fs = require('fs');
const path = require('path');

const industryDir = path.join(__dirname, 'risk-manager/industry-data');

// Get all .md files in the industry-data directory
const files = fs.readdirSync(industryDir).filter(f => f.endsWith('.md'));

files.forEach(file => {
    const fullPath = path.join(industryDir, file);
    let content = fs.readFileSync(fullPath, 'utf8');

    const originalLength = content.length;

    // Remove inline citations like [^1][^2]
    content = content.replace(/\[\^\d+\]/g, '');

    // Remove reference lines like [^1]: https://...
    content = content.replace(/^\[\^\d+\]:.*$/gm, '');

    // Clean up excessive newlines (more than 2)
    content = content.replace(/\n{3,}/g, '\n\n');

    // Trim trailing whitespace
    content = content.trim() + '\n';

    const newLength = content.length;

    if (originalLength !== newLength) {
        fs.writeFileSync(fullPath, content);
        console.log(`Cleaned: ${file} (${originalLength} -> ${newLength} bytes)`);
    }
});

console.log('Done! All files cleaned.');
