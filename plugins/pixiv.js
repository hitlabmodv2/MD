const axios = require('axios');
const cheerio = require('cheerio');

// Anime Image APIs untuk random images
const ANIME_APIS = [
    'https://api.waifu.pics/sfw/waifu',
    'https://api.waifu.pics/sfw/neko', 
    'https://api.waifu.im/search/',
    'https://danbooru.donmai.us/posts.json?limit=1&random=true&tags=rating:general',
    'https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1&limit=1&tags=rating:safe',
];

// Simple Pixiv scraper - hanya untuk download gambar + caption
const axiosInstance = axios.create({
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://www.pixiv.net/'
    },
    timeout: 30000,
    validateStatus: status => status < 500
});

// Fetch random anime image dari berbagai API
async function getRandomAnimeImage() {
    const randomApi = ANIME_APIS[Math.floor(Math.random() * ANIME_APIS.length)];
    
    try {
        let imageData = {};
        
        if (randomApi.includes('waifu.pics')) {
            const response = await axiosInstance.get(randomApi);
            imageData = {
                url: response.data.url,
                source: 'Waifu.pics',
                title: 'Random Waifu',
                artist: 'Various Artists'
            };
        } else if (randomApi.includes('waifu.im')) {
            const response = await axiosInstance.get(randomApi);
            const result = response.data.images?.[0] || response.data;
            imageData = {
                url: result.url || result.preview_url,
                source: 'Waifu.im',
                title: result.tags?.map(tag => tag.name).join(', ') || 'Random Anime',
                artist: result.artist?.name || 'Various Artists'
            };
        } else if (randomApi.includes('danbooru')) {
            const response = await axiosInstance.get(randomApi);
            const post = response.data[0];
            imageData = {
                url: post.large_file_url || post.file_url,
                source: 'Danbooru',
                title: post.tag_string_character || post.tag_string_general.split(' ').slice(0, 3).join(', '),
                artist: post.tag_string_artist || 'Various Artists'
            };
        } else if (randomApi.includes('safebooru')) {
            const response = await axiosInstance.get(randomApi);
            const post = response.data[0];
            const imageUrl = `https://safebooru.org/images/${post.directory}/${post.image}`;
            imageData = {
                url: imageUrl,
                source: 'SafeBooru',
                title: post.tags.split(' ').slice(0, 3).join(', '),
                artist: 'Various Artists'
            };
        }
        
        return imageData;
    } catch (error) {
        // Fallback ke API lain jika gagal
        console.log(`Failed with ${randomApi}, trying fallback...`);
        return await getFallbackAnimeImage();
    }
}

// Fallback function jika API utama gagal
async function getFallbackAnimeImage() {
    try {
        const response = await axiosInstance.get('https://api.waifu.pics/sfw/waifu');
        return {
            url: response.data.url,
            source: 'Waifu.pics',
            title: 'Random Waifu',
            artist: 'Various Artists'
        };
    } catch (error) {
        throw new Error('Semua API anime tidak tersedia');
    }
}

// Extract Pixiv ID dari URL atau langsung ID
function extractPixivId(input) {
    if (/^\d+$/.test(input)) return input;
    
    const match = input.match(/pixiv\.net\/(?:en\/)?artworks\/(\d+)/);
    return match ? match[1] : null;
}

// Ambil data artwork dari Pixiv
async function getPixivData(artworkId) {
    try {
        const url = `https://www.pixiv.net/en/artworks/${artworkId}`;
        const response = await axiosInstance.get(url);
        
        if (response.status === 404) {
            throw new Error('Artwork tidak ditemukan');
        }
        
        const $ = cheerio.load(response.data);
        
        const title = $('meta[property="og:title"]').attr('content') || 'Unknown Title';
        const image = $('meta[property="og:image"]').attr('content');
        
        if (!image) {
            throw new Error('Gambar tidak ditemukan');
        }
        
        // Extract artist dari title
        let artist = 'Unknown Artist';
        const artistMatch = title.match(/by\s+([^|]+)/i);
        if (artistMatch) {
            artist = artistMatch[1].trim();
        }
        
        return {
            id: artworkId,
            title: title.split(' - ')[0],
            artist: artist,
            imageUrl: image
        };
        
    } catch (error) {
        throw error;
    }
}

// Download gambar dari Pixiv
async function downloadImage(imageUrl) {
    try {
        const response = await axiosInstance.get(imageUrl, {
            responseType: 'arraybuffer',
            headers: {
                'Referer': 'https://www.pixiv.net/'
            }
        });
        
        if (response.status !== 200) {
            throw new Error('Gagal download gambar');
        }
        
        return Buffer.from(response.data);
    } catch (error) {
        throw error;
    }
}

// Main handler
let handler = async (m, { conn, args }) => {
    try {
        // Jika tidak ada args, tampilkan random anime image
        if (!args[0]) {
            await m.reply(`🌸 *RANDOM ANIME IMAGE* 🌸

⏳ Mencari gambar anime random untuk kamu...
🎨 Mengambil dari database anime terbaik...`);

            // Get random anime image
            const animeData = await getRandomAnimeImage();
            const imageBuffer = await downloadImage(animeData.url);
            
            const caption = `🌸 *RANDOM ANIME ARTWORK* ✨

📝 *Judul:* ${animeData.title}
👨‍🎨 *Artist:* ${animeData.artist}  
🔗 *Source:* ${animeData.source}
📊 *Size:* ${Math.round(imageBuffer.length / 1024)} KB

🎋 *Safe for Work* | 🎨 *High Quality Anime*
⚡ Ketik \`.pixiv\` lagi untuk gambar random lainnya!`;

            await conn.sendMessage(m.chat, {
                image: imageBuffer,
                caption: caption
            });
            return;
        }
        
        // Jika ada args, cek apakah itu pixiv ID/URL
        if (args[0] === 'help' || args[0] === 'info') {
            return m.reply(`🎨 *PIXIV & ANIME DOWNLOADER* 

🌸 *Mode Random (Recommended):*
• \`.pixiv\` - Random anime image (SFW)

🔞 *Mode Pixiv (18+):*  
• \`.pixiv [ID]\` - Download by Pixiv ID
• \`.pixiv [URL]\` - Download by Pixiv URL

⚙️ *Contoh Pixiv:*
• \`.pixiv 75523989\`
• \`.pixiv https://pixiv.net/artworks/75523989\`

📥 Semua gambar akan dikirim dengan detail lengkap!`);
        }
        
        // Proses download
        const input = args.join(' ');
        const artworkId = extractPixivId(input);
        
        if (!artworkId) {
            return m.reply(`❌ *Format salah!*

✅ *Yang benar:*
.pixiv 75523989
.pixiv https://pixiv.net/artworks/75523989`);
        }
        
        // Loading
        await m.reply(`⏳ *Mengunduh...*

🎨 ID: ${artworkId}
📥 Mengambil data...`);
        
        // Ambil data artwork
        const artwork = await getPixivData(artworkId);
        
        // Download gambar
        const imageBuffer = await downloadImage(artwork.imageUrl);
        
        // Buat caption
        const caption = `🎨 *PIXIV ARTWORK*

📝 *Title:* ${artwork.title}
👨‍🎨 *Artist:* ${artwork.artist}  
🆔 *ID:* ${artwork.id}
📊 *Size:* ${Math.round(imageBuffer.length / 1024)} KB

🔞 *Adult Content* | 🎨 *High Quality*`;

        // Kirim gambar dengan caption
        await conn.sendMessage(m.chat, {
            image: imageBuffer,
            caption: caption
        });
        
    } catch (error) {
        console.error('Pixiv Error:', error);
        
        return m.reply(`❌ *Download Gagal!*

🚫 ${error.message}

💡 *Tips:*
• Pastikan ID/URL benar
• Coba ID artwork lain
• Artwork mungkin private/dihapus`);
    }
};

handler.help = ['pixiv', 'anime', 'waifu'];
handler.tags = ['anime', 'downloader'];
handler.command = /^pixiv$/i;
handler.limit = true;
handler.group = false;

module.exports = handler;