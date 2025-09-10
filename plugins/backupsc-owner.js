// 🔥® Rin-Okumura™ 🔥
// 👿 Creator: dxyz
// ⚡ Plugin: backupsc-owner.js

const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

// Load config function
function loadConfig() {
    try {
        // Get owner numbers from global config
        const owners = global.config?.owner || ['6282263096788'];
        const primaryOwner = owners[0] || '6282263096788';
        
        return {
        bot: {
            mode: global.config?.mode || 'self',
            owners: owners, // Array of all owners
            primaryOwner: primaryOwner, // First owner as primary
            prefix: '.'
        },
        backupTarget: primaryOwner // Use primary owner as backup target
        };
    } catch (error) {
        return {
        bot: {
            mode: 'self',
            owners: ['6282263096788'],
            primaryOwner: '6282263096788',
            prefix: '.'
        },
        backupTarget: '6282263096788'
        };
    }
}

// Check access permission - HANYA OWNER YANG BISA PAKAI (TIDAK PEDULI MODE)
function checkAccess(senderNumber, config, fromMe = false) {
    if (!config || !config.bot) return false;

    // Get all owner numbers
    const owners = config.bot.owners || [];
    
    // Remove @s.whatsapp.net if present
    const cleanSender = senderNumber.replace('@s.whatsapp.net', '');
    
    // Check if sender is one of the owners OR fromMe
    const isOwner = owners.some(owner => {
        const cleanOwner = owner.replace('@s.whatsapp.net', '');
        return cleanSender === cleanOwner;
    });

    // FITUR INI KHUSUS OWNER SAJA - TIDAK PEDULI MODE PUBLIC/SELF
    return fromMe || isOwner;
}

// Create ZIP backup of source code - OPTIMIZED VERSION
async function createSourceCodeZip() {
    return new Promise((resolve, reject) => {
        const tempPath = './temp';

        // Create temp directory if it doesn't exist
        if (!fs.existsSync(tempPath)) {
        fs.mkdirSync(tempPath, { recursive: true });
        }

        // Generate version number based on existing files
        let versionNumber = 1;
        try {
        const existingFiles = fs.readdirSync(tempPath).filter(file => 
            file.startsWith('SourceCode_Backup_V') && file.endsWith('.zip')
        );

        if (existingFiles.length > 0) {
            const versions = existingFiles.map(file => {
                const match = file.match(/V(\d+)_/);
                return match ? parseInt(match[1]) : 0;
            });
            versionNumber = Math.max(...versions) + 1;
        }
        } catch (error) {
        // If can't read temp directory, just use version 1
        }

        const now = new Date();
        const jakartaTime = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Jakarta"}));
        const dateStr = jakartaTime.toLocaleDateString('id-ID').replace(/\//g, '-');
        const timeStr = jakartaTime.toLocaleTimeString('id-ID', { hour12: false }).replace(/:/g, '');

        const zipFileName = `SourceCode_Backup_V${versionNumber}_${dateStr}_${timeStr}.zip`;
        const zipPath = path.join(tempPath, zipFileName);

        const output = fs.createWriteStream(zipPath);
        const archive = archiver('zip', {
        zlib: { level: 5 }, // Reduced compression for speed
        gzip: false,
        statConcurrency: 1, // Process files one at a time
        store: false // Don't store large files uncompressed
        });

        // Timeout handler
        const timeout = setTimeout(() => {
        archive.abort();
        reject(new Error('Source code backup timeout - process took too long'));
        }, 120000); // 2 minute timeout

        output.on('close', () => {
        clearTimeout(timeout);
        resolve({
            path: zipPath,
            filename: zipFileName,
            size: archive.pointer()
        });
        });

        archive.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
        });

        archive.on('warning', (err) => {
        if (err.code === 'ENOENT') {
            // Silent warning
        } else {
            clearTimeout(timeout);
            reject(err);
        }
        });

        archive.pipe(output);

        // Optimized file processing with priority-based inclusion
        const priorityFiles = ['package.json', 'config.js', 'index.js', 'main.js', 'handler.js'];
        const priorityDirs = ['plugins', 'lib', 'scrapers', 'src'];

        // Skip these heavy directories entirely - PASTIKAN node_modules TIDAK IKUT BACKUP
        const excludeDirs = ['node_modules', 'temp', 'sessions', '.git', 'coverage', 'dist', 'build', 'attached_assets', '.replit'];
        const allowedExtensions = ['.js', '.json', '.md', '.mjs'];

        // Optimized file processing function
        const addToArchive = (currentPath, archivePath = '', depth = 0) => {
        // Limit recursion depth to prevent deep scanning
        if (depth > 10) return;

        try {
            const items = fs.readdirSync(currentPath);

            // Process priority files first
            items.forEach(item => {
                if (priorityFiles.includes(item)) {
                    const fullPath = path.join(currentPath, item);
                    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
                        archive.file(fullPath, { name: archivePath ? path.join(archivePath, item) : item });
                    }
                }
            });

            // Process directories and other files
            items.forEach(item => {
                // Skip if already processed as priority file
                if (priorityFiles.includes(item)) return;

                const fullPath = path.join(currentPath, item);
                const relativePath = archivePath ? path.join(archivePath, item) : item;

                // Skip excluded directories - PASTIKAN node_modules TIDAK IKUT
                if (excludeDirs.includes(item)) return;

                // Skip hidden files and temporary files
                if (item.startsWith('.') || item.includes('~') || 
                    item.endsWith('.bak') || item.endsWith('.tmp') ||
                    item.endsWith('.log') || item.endsWith('.backup')) return;

                try {
                    const stats = fs.statSync(fullPath);

                    if (stats.isDirectory()) {
                        // Only process priority directories or limit depth
                        if (priorityDirs.includes(item) || depth < 3) {
                            addToArchive(fullPath, relativePath, depth + 1);
                        }
                    } else {
                        // Only include essential file types
                        const ext = path.extname(item).toLowerCase();
                        if (allowedExtensions.includes(ext) && stats.size < 5 * 1024 * 1024) { // Max 5MB per file
                            archive.file(fullPath, { name: relativePath });
                        }
                    }
                } catch (error) {
                    // Skip files that can't be accessed
                }
            });
        } catch (error) {
            // Skip directories that can't be read
        }
        };

        // Start the optimized archiving process
        addToArchive('./');

        // Finalize with progress tracking
        setTimeout(() => {
        archive.finalize();
        }, 100); // Small delay to ensure all files are queued
    });
}

// Get source code statistics
function getSourceCodeStats() {
    let totalFiles = 0;
    let totalFolders = 0;
    let totalSize = 0;
    const fileTypes = {};

    const excludeDirs = ['node_modules', 'temp', 'sessions', '.git', 'coverage', 'dist', 'build', 'attached_assets', '.replit'];
    const allowedExtensions = ['.js', '.json', '.md', '.mjs', '.txt', '.html', '.css'];
    const importantFiles = ['README', 'LICENSE', 'CHANGELOG', 'package.json', 'config.js'];

    const countFiles = (dirPath, relativePath = '') => {
        if (!fs.existsSync(dirPath)) return;

        const items = fs.readdirSync(dirPath);

        items.forEach(item => {
        const fullPath = path.join(dirPath, item);
        const itemRelativePath = relativePath ? path.join(relativePath, item) : item;

        try {
            const stats = fs.statSync(fullPath);

            if (stats.isDirectory()) {
                // Skip excluded directories
                if (!excludeDirs.includes(item) && !item.startsWith('.')) {
                    totalFolders++;
                    countFiles(fullPath, itemRelativePath);
                }
            } else {
                // Skip hidden files except allowed ones
                if (item.startsWith('.')) {
                    const allowedHiddenFiles = ['.gitignore', '.gitkeep'];
                    if (!allowedHiddenFiles.includes(item)) return;
                }

                // Skip temporary and backup files
                if (item.endsWith('.bak') || item.endsWith('.backup') || 
                    item.endsWith('.old') || item.endsWith('.orig') ||
                    item.includes('~') || item.startsWith('#')) {
                    return;
                }

                // Only count important files
                const ext = path.extname(item).toLowerCase();
                if (allowedExtensions.includes(ext) || 
                    importantFiles.some(name => item.toLowerCase().includes(name.toLowerCase()))) {
                    totalFiles++;
                    totalSize += stats.size;

                    const fileExt = ext || 'no-ext';
                    fileTypes[fileExt] = (fileTypes[fileExt] || 0) + 1;
                }
            }
        } catch (error) {
            // Skip files that can't be accessed
        }
        });
    };

    countFiles('./');

    return {
        totalFiles,
        totalFolders,
        totalSize,
        fileTypes
    };
}

let handler = async (m, { conn, text, isROwner, usedPrefix, command }) => {
    try {
        const config = loadConfig();
        if (!config) return;

        // Get sender number
        const senderNumber = m.sender;
        const cleanSender = senderNumber.replace('@s.whatsapp.net', '');
        const fromMe = m.fromMe || false;

        // Check access permission - hanya owner yang bisa
        if (!checkAccess(senderNumber, config, fromMe)) {
        return; // Silent return for unauthorized users
        }

        // Send processing message first
        const processingMsg = `╭━━━『 🔄 MEMPROSES BACKUP SOURCE CODE 』━━━❀
┃ 
┃ ⏳ *Sedang Membuat Backup ZIP...*
┃ 
┃ 🔧 *Proses OPTIMIZED:*
┃ ▫️ Scanning priority files... 📂
┃ ▫️ Kompresi level 5 (balanced) 🗜️
┃ ▫️ Filter ekstensi (.js/.json/.md/.mjs) ⚡
┃ ▫️ Skip folder berat (node_modules) 🚀
┃ ▫️ Limit file size max 5MB 📏
┃ 
┃ ⚡ *Estimasi: 60-120 detik*
┃ 
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀`;

        await m.reply(processingMsg);

        // Target number for backup - KIRIM KE 6282263096788
        const targetNumber = config.backupTarget || '6282263096788';
        const targetJid = targetNumber.includes('@') ? targetNumber : `${targetNumber}@s.whatsapp.net`;

        // Get source code statistics
        const sourceStats = getSourceCodeStats();

        // Create ZIP backup
        const zipInfo = await createSourceCodeZip();

        // Get current time info
        const now = new Date();
        const jakartaTime = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Jakarta"}));

        const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
                           'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

        const dayName = dayNames[jakartaTime.getDay()];
        const date = jakartaTime.getDate();
        const monthName = monthNames[jakartaTime.getMonth()];
        const year = jakartaTime.getFullYear();
        const time = jakartaTime.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit',
            timeZone: 'Asia/Jakarta' 
        });

        // Sensor number function
        function sensorNumber(number) {
            const clean = number.replace('@s.whatsapp.net', '');
            if (clean.length < 6) return clean;
            const start = clean.substring(0, 6);
            const end = clean.substring(clean.length - 3);
            return `${start}***${end}`;
        }

        // Format file size
        function formatFileSize(bytes) {
            if (bytes === 0) return '0 Bytes';
            const k = 1024;
            const sizes = ['Bytes', 'KB', 'MB', 'GB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));
            return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
        }

        // Caption for the ZIP file
        const zipCaption = `╭━━━『 📦 WhatsApp Bot Source Code Backup 』━━━❀
┃ 
┃ 🤖 *Bot Source Code ZIP Backup*
┃ 
┃ 📅 *Backup Info*
┃ ▫️ Tanggal: ${dayName}, ${date} ${monthName} ${year}
┃ ▫️ Waktu: ${time} WIB 🇮🇩
┃ ▫️ Size: ${formatFileSize(zipInfo.size)}
┃ 
┃ 📊 *Contents*
┃ ▫️ Source Files: ${sourceStats.totalFiles} files
┃ ▫️ Source Folders: ${sourceStats.totalFolders} folders
┃ ▫️ Config File: ✅ Included
┃ ▫️ Total Data: ${formatFileSize(sourceStats.totalSize)}
┃ ▫️ Compression: Level 5
┃ 
┃ 🔐 *Security*
┃ ▫️ Requester: ${sensorNumber(cleanSender)}
┃ ▫️ Bot Mode: OWNER ONLY 🔒
┃ ▫️ Authorization: ✅ Verified
┃ ▫️ From Me: ${fromMe ? '✅ Yes' : '❌ No'}
┃ 
┃ ⚠️  *PENTING:*
┃ ▫️ File ini berisi source code bot
┃ ▫️ Simpan dengan aman dan jangan bagikan
┃ ▫️ Gunakan untuk backup/restore
┃ ▫️ node_modules TIDAK ikut backup ✅
┃ 
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

🔒 *Backup Source Code ZIP - Handle with Care!*`;

        // Send ZIP file ke 6282263096788
        await conn.sendMessage(targetJid, {
            document: fs.readFileSync(zipInfo.path),
            fileName: zipInfo.filename,
            mimetype: 'application/zip',
            caption: zipCaption
        });

        // Create success message
        const successMessage = `╭━━━『 📦 SOURCE CODE BACKUP BERHASIL 』━━━❀
┃ 
┃ ✅ *ZIP Source Code Berhasil Dikirim!*
┃ 
┃ 📅 *Informasi Waktu*
┃ ▫️ Tanggal: ${dayName}, ${date} ${monthName} ${year}
┃ ▫️ Waktu: ${time} WIB 🇮🇩
┃ ▫️ Timezone: Asia/Jakarta
┃ 
┃ 🤖 *Status Bot*
┃ ▫️ Mode: OWNER ONLY 🔒
┃ ▫️ Prefix: ${config.bot.prefix}
┃ ▫️ Primary Owner: ${sensorNumber(config.bot.primaryOwner)}
┃ ▫️ Status: Online ✅
┃ 
┃ 📊 *Statistik Source Code*
┃ ▫️ Total File: ${sourceStats.totalFiles} files
┃ ▫️ Total Folder: ${sourceStats.totalFolders} folders
┃ ▫️ Total Size: ${formatFileSize(sourceStats.totalSize)}
┃ ▫️ JavaScript Files: ${sourceStats.fileTypes['.js'] || 0}
┃ ▫️ JSON Files: ${sourceStats.fileTypes['.json'] || 0}
┃ ▫️ Markdown Files: ${sourceStats.fileTypes['.md'] || 0}
┃ ▫️ MJS Files: ${sourceStats.fileTypes['.mjs'] || 0}
┃ 
┃ 📦 *Detail ZIP Backup*
┃ ▫️ ZIP Size: ${formatFileSize(zipInfo.size)}
┃ ▫️ Compression: ✅ Level 5
┃ ▫️ Contents: Complete Source Code
┃ ▫️ node_modules: ❌ Excluded
┃ 
┃ 📤 *Target Backup*
┃ ▫️ Tujuan: ${sensorNumber(targetNumber)}
┃ ▫️ Status: Terkirim ✅
┃ ▫️ Format: ZIP Archive
┃ 
┃ 🔐 *Akses Control*
┃ ▫️ Requester: ${sensorNumber(cleanSender)}
┃ ▫️ Mode: OWNER ONLY (Khusus Owner 🔒)
┃ ▫️ Authorization: ✅ Verified
┃ ▫️ From Me: ${fromMe ? '✅ Yes' : '❌ No'}
┃ 
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

🚀 *ZIP source code berhasil dikirim ke ${sensorNumber(targetNumber)}!*`;

        // Send confirmation to requester
        await m.reply(successMessage);

        // Clean up temporary ZIP file after 5 seconds
        setTimeout(() => {
            try {
                if (fs.existsSync(zipInfo.path)) {
                    fs.unlinkSync(zipInfo.path);
                }
            } catch (e) {
                // Silent cleanup error
            }
        }, 5000);

        } catch (error) {
        const errorMessage = `╭━━━『 ❌ BACKUP SOURCE CODE GAGAL 』━━━❀
┃ 
┃ ❌ *Terjadi Kesalahan!*
┃ 
┃ 🔍 *Detail Error:*
┃ ▫️ ${error.message || 'Unknown error'}
┃ 
┃ 💡 *Solusi:*
┃ ▫️ Periksa folder source code
┃ ▫️ Pastikan ada ruang disk
┃ ▫️ Coba lagi dalam beberapa saat
┃ ▫️ Pastikan archiver module tersedia
┃ 
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀`;

        try {
            await m.reply(errorMessage);
        } catch (e) {
            // Silent error
        }
        }
}

handler.help = ['backupsc']
handler.tags = ['owner']
handler.command = /^(backupsc|backup-sc|backupsource)$/i
handler.owner = true

module.exports = handler