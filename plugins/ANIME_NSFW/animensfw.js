const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Load config function
function loadConfig() {
    try {
        const configPath = path.join(process.cwd(), 'config.json');
        if (fs.existsSync(configPath)) {
            const configData = fs.readFileSync(configPath, 'utf8');
            return JSON.parse(configData);
        }
    } catch (error) {
        // Silent error
    }

    return {
        bot: { mode: 'public', prefix: '.', owner: '', botNumber: '' }
    };
}

// Check access permission based on bot mode
function checkAccess(senderNumber, config) {
    if (!config || !config.bot) return true; // Default allow

    const botMode = config.bot.mode || 'public';
    const ownerNumber = config.bot.owner || '';
    const botNumber = config.bot.botNumber || '';

    // Remove @s.whatsapp.net if present
    const cleanSender = senderNumber.replace('@s.whatsapp.net', '');
    const cleanOwner = ownerNumber.replace('@s.whatsapp.net', '');
    const cleanBot = botNumber.replace('@s.whatsapp.net', '');

    if (botMode === 'self') {
        // Only owner and bot number can use
        return cleanSender === cleanOwner || cleanSender === cleanBot;
    } else if (botMode === 'public') {
        // Everyone can use
        return true;
    }

    return true; // Default allow
}

// Daftar kategori anime yang tersedia dan sudah diverifikasi working
const animeCategories = {
    // ======== SFW CATEGORIES ========
    sfw: {
        'waifu': 'https://api.waifu.pics/sfw/waifu',
        'neko': 'https://api.waifu.pics/sfw/neko',
        'shinobu': 'https://api.waifu.pics/sfw/shinobu',
        'megumin': 'https://api.waifu.pics/sfw/megumin',
        'bully': 'https://api.waifu.pics/sfw/bully',
        'cuddle': 'https://api.waifu.pics/sfw/cuddle',
        'cry': 'https://api.waifu.pics/sfw/cry',
        'hug': 'https://api.waifu.pics/sfw/hug',
        'awoo': 'https://api.waifu.pics/sfw/awoo',
        'kiss': 'https://api.waifu.pics/sfw/kiss',
        'lick': 'https://api.waifu.pics/sfw/lick',
        'pat': 'https://api.waifu.pics/sfw/pat',
        'smug': 'https://api.waifu.pics/sfw/smug',
        'bonk': 'https://api.waifu.pics/sfw/bonk',
        'yeet': 'https://api.waifu.pics/sfw/yeet',
        'blush': 'https://api.waifu.pics/sfw/blush',
        'smile': 'https://api.waifu.pics/sfw/smile',
        'wave': 'https://api.waifu.pics/sfw/wave',
        'highfive': 'https://api.waifu.pics/sfw/highfive',
        'handhold': 'https://api.waifu.pics/sfw/handhold',
        'nom': 'https://api.waifu.pics/sfw/nom',
        'bite': 'https://api.waifu.pics/sfw/bite',
        'glomp': 'https://api.waifu.pics/sfw/glomp',
        'slap': 'https://api.waifu.pics/sfw/slap',
        'kill': 'https://api.waifu.pics/sfw/kill',
        'kick': 'https://api.waifu.pics/sfw/kick',
        'happy': 'https://api.waifu.pics/sfw/happy',
        'wink': 'https://api.waifu.pics/sfw/wink',
        'poke': 'https://api.waifu.pics/sfw/poke',
        'dance': 'https://api.waifu.pics/sfw/dance',
        'cringe': 'https://api.waifu.pics/sfw/cringe'
    },

    // ======== NSFW CATEGORIES ========
    nsfw: {
        'waifu18': 'https://api.waifu.pics/nsfw/waifu',
        'neko18': 'https://api.waifu.pics/nsfw/neko',
        'trap': 'https://api.waifu.pics/nsfw/trap',
        'blowjob': 'https://api.waifu.pics/nsfw/blowjob',
        'cum': 'https://api.waifu.pics/nsfw/cum',
        'milf': 'https://api.waifu.pics/type/milf',
        'paizuri': 'https://api.waifu.pics/type/paizuri',
        'tentacle': 'https://api.waifu.pics/type/tentacle',
        'succubus': 'https://api.waifu.pics/type/succubus',
        'shinobu18': 'https://api.waifu.pics/type/shinobu',
        'megumin18': 'https://api.waifu.pics/type/megumin',
        'bdsm': 'https://api.waifu.pics/type/bdsm',
        'hentai': 'https://api.waifu.pics/type/hentai',
        'ahegao': 'https://api.waifu.pics/type/ahegao',
        'uniform': 'https://api.waifu.pics/type/uniform',
        'orgy': 'https://api.waifu.pics/type/orgy',
        'maid': 'https://api.waifu.pics/type/maid',
        'marin': 'https://api.waifu.pics/type/marin-kitagawa',
        'raiden': 'https://api.waifu.pics/type/raiden-shogun',
        'oppai': 'https://api.waifu.pics/type/oppai',
        'selfies': 'https://api.waifu.pics/type/selfies',
        'oral': 'https://api.waifu.pics/many/oral',
        'ass': 'https://api.waifu.pics/many/ass',
        'boobs': 'https://api.waifu.pics/many/boobs',
        'thigh': 'https://api.waifu.pics/many/thigh',
        'pussy': 'https://api.waifu.pics/many/pussy',
        'classic': 'https://api.waifu.pics/many/classic',
        'kitsune': 'https://api.waifu.pics/many/kitsune',
        'kemonomimi': 'https://api.waifu.pics/many/kemonomimi',
        'public': 'https://api.waifu.pics/many/public',
        'ero': 'https://api.waifu.pics/many/ero',
        'elf': 'https://api.waifu.pics/many/elf',
        'yuri': 'https://api.waifu.pics/many/yuri',
        'pantsu': 'https://api.waifu.pics/many/pantsu',
        'glasses': 'https://api.waifu.pics/many/glasses'
    }
};

// Kategori populer untuk quick access
const popularCategories = {
    sfw: ['waifu', 'neko', 'hug', 'kiss', 'pat', 'cuddle'],
    nsfw: ['waifu18', 'neko18', 'hentai', 'milf', 'ahegao', 'maid']
};

// Fungsi untuk mendapatkan informasi format file dari URL
function getFileFormat(url) {
    try {
        const urlObj = new URL(url);
        const pathname = urlObj.pathname.toLowerCase();
        const extension = pathname.split('.').pop();

        const imageFormats = {
            'jpg': 'JPEG',
            'jpeg': 'JPEG',
            'png': 'PNG',
            'gif': 'GIF',
            'webp': 'WebP',
            'bmp': 'BMP',
            'svg': 'SVG',
            'ico': 'ICO',
            'tiff': 'TIFF',
            'tif': 'TIFF',
            'avif': 'AVIF',
            'heic': 'HEIC',
            'heif': 'HEIF'
        };

        return imageFormats[extension] || 'Auto Detect';
    } catch (error) {
        return 'Auto Detect';
    }
}

// Fungsi untuk memvalidasi URL gambar
async function validateImageUrl(url) {
    try {
        const response = await axios.head(url, {
            timeout: 5000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        const contentType = response.headers['content-type'] || '';
        const contentLength = response.headers['content-length'] || 0;

        // Cek apakah content-type adalah gambar
        const isImage = contentType.startsWith('image/') ||
            contentType.includes('gif') ||
            contentType.includes('jpeg') ||
            contentType.includes('png') ||
            contentType.includes('webp');

        return {
            isValid: isImage && response.status === 200,
            contentType: contentType,
            size: parseInt(contentLength) || 0,
            sizeFormatted: formatFileSize(parseInt(contentLength) || 0)
        };
    } catch (error) {
        return { isValid: false, contentType: '', size: 0, sizeFormatted: '0 B' };
    }
}

// Fungsi untuk format ukuran file
function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Fungsi untuk mendapatkan gambar anime
async function getAnimeImage(category) {
    try {
        // Cek kategori di SFW atau NSFW
        let apiUrl = null;
        let categoryType = '';

        if (animeCategories.sfw[category]) {
            apiUrl = animeCategories.sfw[category];
            categoryType = 'SFW';
        } else if (animeCategories.nsfw[category]) {
            apiUrl = animeCategories.nsfw[category];
            categoryType = 'NSFW';
        }

        if (!apiUrl) {
            throw new Error('Kategori tidak ditemukan');
        }

        const response = await axios.get(apiUrl, {
            timeout: 15000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        if (response.data && response.data.url) {
            const imageUrl = response.data.url;

            // Validasi URL gambar
            const validation = await validateImageUrl(imageUrl);

            if (validation.isValid) {
                const fileFormat = getFileFormat(imageUrl);

                return {
                    url: imageUrl,
                    category: category,
                    categoryType: categoryType,
                    source: 'waifu.pics',
                    format: fileFormat,
                    contentType: validation.contentType,
                    size: validation.size,
                    sizeFormatted: validation.sizeFormatted,
                    isAnimated: validation.contentType.includes('gif') || fileFormat === 'GIF'
                };
            }
        }

        throw new Error('API tidak merespons dengan gambar valid');

    } catch (error) {
        throw error;
    }
}

// Function untuk mendapatkan kategori random
function getRandomCategory(type = 'both') {
    let categories = [];
    
    if (type === 'sfw') {
        categories = Object.keys(animeCategories.sfw);
    } else if (type === 'nsfw') {
        categories = Object.keys(animeCategories.nsfw);
    } else {
        categories = [...Object.keys(animeCategories.sfw), ...Object.keys(animeCategories.nsfw)];
    }
    
    return categories[Math.floor(Math.random() * categories.length)];
}

// Function untuk menampilkan menu utama dengan full buttons
function showMainMenu(usedPrefix) {
    const totalSfw = Object.keys(animeCategories.sfw).length;
    const totalNsfw = Object.keys(animeCategories.nsfw).length;
    const totalCategories = totalSfw + totalNsfw;
    
    const menuText = `╭━━━『 🎌 ANIME FULL BUTTON MENU 🎌 』━━━❀
┃ 
┃ 🎌 *Selamat datang di Anime Bot Terlengkap!*
┃ 
┃ 📊 *STATISTIK:*
┃ • 🟢 SFW: ${totalSfw} kategori (Aman)
┃ • 🔞 NSFW: ${totalNsfw} kategori (18+)
┃ • 🎯 Total: ${totalCategories} kategori tersedia
┃ 
┃ 🎮 *FITUR LENGKAP:*
┃ • 🔄 Auto Refresh dengan tombol
┃ • 🎲 Random selection SFW/NSFW
┃ • ⚡ Quick access kategori populer
┃ • 📋 Daftar lengkap semua kategori
┃ • 🖼️ Support semua format gambar
┃ • 🎞️ Support GIF animasi
┃ 
┃ 💡 *GUNAKAN TOMBOL DI BAWAH!*
┃ ⚠️ *NSFW*: Hanya untuk 18+ tahun!
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

🤖 *Powered by Kashiwada-san Bot* ✨`;

    // Tombol menu utama yang lengkap
    const buttons = [
        {
            buttonId: `${usedPrefix}animensfw random-sfw`,
            buttonText: { displayText: '🟢 RANDOM SFW' },
            type: 1
        },
        {
            buttonId: `${usedPrefix}animensfw random-nsfw`,
            buttonText: { displayText: '🔞 RANDOM NSFW' },
            type: 1
        },
        {
            buttonId: `${usedPrefix}animensfw list`,
            buttonText: { displayText: '📋 SEMUA KATEGORI' },
            type: 1
        }
    ];

    // URL gambar anime menarik untuk menu utama
    const menuImageUrl = "https://files.catbox.moe/ezuvu4.jpg";

    return { 
        text: menuText, 
        buttons: buttons, 
        image: menuImageUrl 
    };
}

// Function untuk menampilkan kategori populer
function showPopularMenu(usedPrefix, type = 'sfw') {
    const categories = popularCategories[type];
    const typeEmoji = type === 'sfw' ? '🟢' : '🔞';
    const typeText = type === 'sfw' ? 'SFW (AMAN)' : 'NSFW (18+)';
    
    const menuText = `╭━━━『 ${typeEmoji} KATEGORI POPULER ${typeText} ${typeEmoji} 』━━━❀
┃ 
┃ ⭐ *Kategori Paling Disukai:*
┃ 
${categories.map((cat, index) => `┃ ${index + 1}. ${cat.toUpperCase()} - ${type === 'sfw' ? 'Aman untuk semua' : '18+ saja'}`).join('\n')}
┃ 
┃ 💡 *Pilih kategori dengan tombol di bawah!*
┃ ${type === 'nsfw' ? '⚠️ *PERINGATAN: Konten dewasa 18+*' : '✅ *Konten aman untuk semua umur*'}
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

🤖 *Powered by Kashiwada-san Bot* ✨`;

    // Tombol untuk kategori populer (maksimal 3 per row)
    const buttons = categories.slice(0, 3).map(cat => ({
        buttonId: `${usedPrefix}animensfw ${cat}`,
        buttonText: { displayText: `${typeEmoji} ${cat.toUpperCase()}` },
        type: 1
    }));

    return { text: menuText, buttons: buttons };
}

// Function untuk menampilkan daftar kategori dengan pagination buttons
function showCategoriesList(usedPrefix, page = 1) {
    const sfwCategories = Object.keys(animeCategories.sfw);
    const nsfwCategories = Object.keys(animeCategories.nsfw);
    const totalCategories = sfwCategories.length + nsfwCategories.length;
    
    let listText = `╭━━━『 📋 DAFTAR LENGKAP KATEGORI ANIME 📋 』━━━❀
┃ 
┃ 🎌 *Total Kategori: ${totalCategories}*
┃ 🟢 *SFW: ${sfwCategories.length} kategori*
┃ 🔞 *NSFW: ${nsfwCategories.length} kategori*
┃ 
┃ ═══ 🟢 SFW CATEGORIES (Safe) ═══
`;
    
    sfwCategories.forEach((cat, index) => {
        listText += `┃ ${index + 1}. ${usedPrefix}animensfw ${cat}\n`;
    });
    
    listText += `┃
┃ ═══ 🔞 NSFW CATEGORIES (18+) ═══
`;
    
    nsfwCategories.forEach((cat, index) => {
        listText += `┃ ${sfwCategories.length + index + 1}. ${usedPrefix}animensfw ${cat}\n`;
    });
    
    listText += `┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

💡 *Cara Penggunaan:*
• Ketik: ${usedPrefix}animensfw [kategori]
• Contoh SFW: ${usedPrefix}animensfw waifu
• Contoh NSFW: ${usedPrefix}animensfw waifu18

🟢 *SFW* = Safe For Work (Aman)
🔞 *NSFW* = Not Safe For Work (18+)`;

    // Tombol navigasi untuk list
    const buttons = [
        {
            buttonId: `${usedPrefix}animensfw menu`,
            buttonText: { displayText: '🏠 MENU UTAMA' },
            type: 1
        },
        {
            buttonId: `${usedPrefix}animensfw random-sfw`,
            buttonText: { displayText: '🎲 RANDOM SFW' },
            type: 1
        },
        {
            buttonId: `${usedPrefix}animensfw random-nsfw`,
            buttonText: { displayText: '🎲 RANDOM NSFW' },
            type: 1
        }
    ];
    
    return { text: listText, buttons: buttons };
}

// Main handler untuk plugin
let handler = async (m, { conn, usedPrefix, command, args }) => {
    try {
        // Jika tidak ada argumen atau argumen adalah 'menu', tampilkan menu utama dengan gambar
        if (!args[0] || args[0].toLowerCase() === 'menu') {
            const menuData = showMainMenu(usedPrefix);
            
            const buttonMessage = {
                image: { url: menuData.image },
                caption: menuData.text,
                footer: '🎌 Pilih opsi dengan tombol di bawah untuk pengalaman terbaik!',
                buttons: menuData.buttons,
                headerType: 4
            };

            return await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
        }

        // Handle random SFW
        if (args[0].toLowerCase() === 'random-sfw') {
            const randomCategory = getRandomCategory('sfw');
            args[0] = randomCategory; // Set untuk diproses seperti kategori biasa
        }

        // Handle random NSFW
        if (args[0].toLowerCase() === 'random-nsfw') {
            const randomCategory = getRandomCategory('nsfw');
            args[0] = randomCategory; // Set untuk diproses seperti kategori biasa
        }

        // Handle popular SFW menu
        if (args[0].toLowerCase() === 'popular-sfw') {
            const popularData = showPopularMenu(usedPrefix, 'sfw');
            
            try {
                const buttonMessage = {
                    image: { url: "https://files.catbox.moe/ezuvu4.jpg" },
                    caption: popularData.text,
                    footer: '🟢 Pilih kategori SFW favorit Anda!',
                    buttons: popularData.buttons,
                    headerType: 4
                };

                return await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
            } catch (imgError) {
                const buttonMessage = {
                    text: popularData.text,
                    footer: '🟢 Pilih kategori SFW favorit Anda!',
                    buttons: popularData.buttons,
                    headerType: 1
                };

                return await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
            }
        }

        // Handle popular NSFW menu
        if (args[0].toLowerCase() === 'popular-nsfw') {
            const popularData = showPopularMenu(usedPrefix, 'nsfw');
            
            try {
                const buttonMessage = {
                    image: { url: "https://files.catbox.moe/ezuvu4.jpg" },
                    caption: popularData.text,
                    footer: '🔞 Pilih kategori NSFW favorit Anda! (18+)',
                    buttons: popularData.buttons,
                    headerType: 4
                };

                return await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
            } catch (imgError) {
                const buttonMessage = {
                    text: popularData.text,
                    footer: '🔞 Pilih kategori NSFW favorit Anda! (18+)',
                    buttons: popularData.buttons,
                    headerType: 1
                };

                return await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
            }
        }

        // Jika argumen adalah 'list', tampilkan daftar kategori dengan buttons
        if (args[0].toLowerCase() === 'list') {
            const listData = showCategoriesList(usedPrefix);
            
            try {
                // Coba dengan gambar dulu
                const buttonMessage = {
                    image: { url: "https://files.catbox.moe/ezuvu4.jpg" },
                    caption: listData.text,
                    footer: '📋 Daftar lengkap semua kategori anime tersedia',
                    buttons: listData.buttons,
                    headerType: 4
                };

                return await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
            } catch (imgError) {
                // Fallback tanpa gambar jika gambar gagal
                const buttonMessage = {
                    text: listData.text,
                    footer: '📋 Daftar lengkap semua kategori anime tersedia',
                    buttons: listData.buttons,
                    headerType: 1
                };

                return await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
            }
        }

        // Validasi kategori
        const category = args[0].toLowerCase();
        let apiUrl = null;
        let isSFW = false;
        
        // Cek di kategori SFW terlebih dahulu
        if (animeCategories.sfw[category]) {
            apiUrl = animeCategories.sfw[category];
            isSFW = true;
        }
        // Jika tidak ada di SFW, cek di NSFW
        else if (animeCategories.nsfw[category]) {
            apiUrl = animeCategories.nsfw[category];
            isSFW = false;
        }
        // Jika tidak ada di kedua kategori
        else {
            return await m.reply(`❌ Kategori "${category}" tidak ditemukan!\n\n💡 Ketik: ${usedPrefix}animensfw list\nUntuk melihat semua kategori yang tersedia.`);
        }

        // Ambil gambar dari API
        await m.reply(`⏳ Sedang mengambil gambar ${category}... Mohon tunggu sebentar!`);

        const response = await axios.get(apiUrl, {
            timeout: 15000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        if (response.data && response.data.url) {
            const imageUrl = response.data.url;
            const fileFormat = getFileFormat(imageUrl);
            
            const typeEmoji = isSFW ? '🟢' : '🔞';
            const typeText = isSFW ? 'SFW (Safe)' : 'NSFW (18+)';
            const warningText = isSFW ? '✅ Konten aman untuk semua umur' : '⚠️ PERHATIAN: Konten dewasa 18+';
            
            const caption = `╭━━━『 ${typeEmoji} ANIME ${typeText.toUpperCase()} ${typeEmoji} 』━━━❀
┃ 
┃ 🏷️ Kategori: ${category.toUpperCase()}
┃ 🖼️ Format: ${fileFormat}
┃ 📷 Source: waifu.pics
┃ 🎌 Type: ${typeText} Anime
┃ ⚡ Prefix: ${usedPrefix}
┃
┃ ${warningText}
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

🤖 *Powered by Kashiwada-san Bot* ✨`;

            // Tombol interaktif lengkap untuk gambar
            const buttons = [
                {
                    buttonId: `${usedPrefix}animensfw ${category}`,
                    buttonText: { displayText: '🔄 NEXT' },
                    type: 1
                },
                {
                    buttonId: `${usedPrefix}animensfw ${isSFW ? 'random-sfw' : 'random-nsfw'}`,
                    buttonText: { displayText: `🎲 RANDOM ${isSFW ? 'SFW' : 'NSFW'}` },
                    type: 1
                },
                {
                    buttonId: `${usedPrefix}animensfw list`,
                    buttonText: { displayText: '📋 LIST' },
                    type: 1
                }
            ];

            const buttonMessage = {
                image: { url: imageUrl },
                caption: caption,
                footer: isSFW ? '🟢 Konten aman untuk semua umur - Gunakan tombol untuk aksi cepat!' : '🔞 Konten hanya untuk 18+ - Gunakan tombol untuk aksi cepat!',
                buttons: buttons,
                headerType: 4
            };

            await conn.sendMessage(m.chat, buttonMessage, { quoted: m });
            
            const successMessage = isSFW 
                ? `🖼️ Gambar anime ${category} berhasil dikirim!\n\n✨ Format: ${fileFormat} (SFW)\n🎌 Source: waifu.pics\n🟢 Konten aman\n\n💡 Gunakan tombol untuk navigasi cepat!`
                : `🖼️ Gambar anime ${category} berhasil dikirim!\n\n✨ Format: ${fileFormat} (NSFW)\n🎌 Source: waifu.pics\n⚠️ Konten dewasa 18+\n\n💡 Gunakan tombol untuk navigasi cepat!`;
            
            await m.reply(successMessage);

        } else {
            await m.reply(`❌ Gagal mengambil gambar ${category}. Silakan coba lagi!`);
        }

    } catch (error) {
        console.error('Error in animensfw plugin:', error);
        await m.reply(`❌ Terjadi kesalahan saat mengambil gambar ${args[0] || 'anime'}:\n\n🔄 Error: ${error.message}\n💡 Coba perintah lagi dalam beberapa saat!`);
    }
};

// Konfigurasi handler
handler.help = ['animensfw'];
handler.tags = ['anime', 'nsfw'];
handler.command = /^(animensfw)$/i;
handler.limit = false;
handler.group = false;
handler.premium = false;
handler.owner = false;
handler.private = false;

module.exports = handler;