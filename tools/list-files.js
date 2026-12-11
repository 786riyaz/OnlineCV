const fs = require("fs");
const path = require("path");

const rootDir = __dirname;
const outputFile = path.join(rootDir, "file-list.txt");

function getAllFiles(dir) {
    let filesList = [];

    const items = fs.readdirSync(dir, { withFileTypes: true });

    for (const item of items) {
        const fullPath = path.join(dir, item.name);

        if (item.isDirectory()) {
            filesList = filesList.concat(getAllFiles(fullPath));
        } else if (item.isFile()) {
            const relativePath = path.relative(rootDir, fullPath);
            filesList.push(relativePath.replace(/\\/g, "/"));
        }
    }

    return filesList;
}

const allFiles = getAllFiles(rootDir);

fs.writeFileSync(outputFile, allFiles.join("\n"), "utf8");

console.log(`Total files found: ${allFiles.length}`);
console.log(`File list saved to: ${outputFile}`);