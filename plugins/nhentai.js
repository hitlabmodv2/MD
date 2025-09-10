const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const archiver = require('archiver');
const sharp = require('sharp');

// Login credentials
const LOGIN_CREDENTIALS = {
    username: 'Wilykun.js',
    password: '.RADIO07',
    email: 'smart.clam.ffeb@letterprotect.net'
};

// Create axios instance with session cookies
let axiosInstance = null;

// Load config function
function loadConfig() {
    try {
        const configPath = path.join(process.cwd(), 'nhentai-config.json');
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

// Check access permission
function checkAccess(m, config) {
    if (!config || !config.bot) return true;

    const botMode = config.bot.mode || 'public';

    if (botMode === 'public') {
        return true; // Public mode - semua bisa akses
    }

    // Self mode - hanya owner dan bot number
    const senderJid = m.chat;
    let actualSenderNumber;

    if (m.sender) {
        actualSenderNumber = m.sender.split('@')[0];
    } else {
        actualSenderNumber = senderJid?.split('@')[0];
    }

    const isOwner = global.config.owner.includes(actualSenderNumber);

    return isOwner;
}

// Login to nhentai
async function loginToNhentai() {
    try {
        const cookieJar = {};

        // Create axios instance with enhanced anti-bot configuration
        axiosInstance = axios.create({
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
                'Accept-Encoding': 'gzip, deflate, br',
                'Connection': 'keep-alive',
                'Cache-Control': 'no-cache',
                'Sec-Fetch-Dest': 'document',
                'Sec-Fetch-Mode': 'navigate',
                'Sec-Fetch-Site': 'none',
                'Sec-Fetch-User': '?1',
                'Upgrade-Insecure-Requests': '1',
                'sec-ch-ua': '"Chromium";v="122", "Not;A=Brand";v="24", "Google Chrome";v="122"',
                'sec-ch-ua-mobile': '?0',
                'sec-ch-ua-platform': '"Windows"'
            },
            timeout: 30000,
            maxRedirects: 5,
            maxContentLength: 50 * 1024 * 1024,
            maxBodyLength: 50 * 1024 * 1024,
            validateStatus: function (status) {
                return status < 500; // Accept all responses below 500 to handle 403/404 gracefully
            }
        });

        return true;
    } catch (error) {
        return false;
    }
}

// Get image URL from nhentai
function getImageUrl(mediaId, pageNum, fileType) {
    const extensions = { 'j': 'jpg', 'p': 'png', 'g': 'gif' };
    const ext = extensions[fileType] || 'jpg';
    return `https://i.nhentai.net/galleries/${mediaId}/${pageNum}.${ext}`;
}

// Get cover URL from nhentai
function getCoverUrl(mediaId, fileType) {
    const extensions = { 'j': 'jpg', 'p': 'png', 'g': 'gif' };
    const ext = extensions[fileType] || 'jpg';
    return `https://t.nhentai.net/galleries/${mediaId}/cover.${ext}`;
}

// Download image with improved retry and error handling
async function downloadImage(url, retries = 3) {
    for (let i = 0; i < retries; i++) {
        try {
            const response = await axiosInstance.get(url, {
                responseType: 'arraybuffer',
                timeout: 45000, // Increased timeout
                maxContentLength: 10 * 1024 * 1024, // 10MB limit per image
                validateStatus: function (status) {
                    return status < 500; // Accept anything below 500
                }
            });
            
            if (response.status === 403) {
                throw new Error(`Image blocked (403) - IP temporarily blocked`);
            }
            if (response.status === 404) {
                throw new Error(`Image not found (404) - URL may be invalid`);
            }
            if (response.status >= 400) {
                throw new Error(`HTTP ${response.status} - Cannot download image`);
            }
            
            return Buffer.from(response.data);
        } catch (error) {
            if (i === retries - 1) {
                console.error(`Final retry failed for ${url}:`, error.message);
                throw error;
            }
            
            // Exponential backoff with jitter
            const backoffTime = Math.min(1000 * Math.pow(2, i) + Math.random() * 1000, 15000);
            console.log(`Retry ${i + 1}/${retries} for image download in ${backoffTime}ms`);
            await new Promise(resolve => setTimeout(resolve, backoffTime));
        }
    }
}

// Get nhentai gallery info using official API with improved retry logic
async function getNhentaiInfo(code, retries = 3) {
    for (let attempt = 0; attempt < retries; attempt++) {
        try {
            // Create axios instance if not exists
            if (!axiosInstance) {
                const loginSuccess = await loginToNhentai();
                if (!loginSuccess) {
                    throw new Error('Failed to initialize connection to nhentai');
                }
            }

            // Use official API endpoint
            const url = `https://nhentai.net/api/gallery/${code}`;
            
            // Add progressive delay based on attempt number
            const delay = Math.random() * 1000 + (attempt * 1000) + 500;
            await new Promise(resolve => setTimeout(resolve, delay));
            
            console.log(`Attempt ${attempt + 1}/${retries} - Fetching gallery ${code}`);
            
            const response = await axiosInstance.get(url, {
                timeout: 20000, // 20 second timeout
                validateStatus: function (status) {
                    return status < 500; // Accept responses below 500
                }
            });

            // Handle different response statuses with detailed messages
            if (response.status === 403) {
                if (attempt < retries - 1) {
                    console.log(`Rate limited (403), retrying in ${(attempt + 1) * 2000}ms...`);
                    await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 2000));
                    continue;
                }
                throw new Error('Access blocked by website - rate limit aktif, coba lagi dalam 5-10 menit');
            }
            if (response.status === 404) {
                throw new Error(`Gallery dengan kode '${code}' tidak ditemukan atau sudah dihapus`);
            }
            if (response.status === 429) {
                if (attempt < retries - 1) {
                    console.log(`Too many requests (429), waiting longer...`);
                    await new Promise(resolve => setTimeout(resolve, 5000 * (attempt + 1)));
                    continue;
                }
                throw new Error('Terlalu banyak request - coba lagi dalam beberapa menit');
            }
            if (response.status >= 400) {
                throw new Error(`HTTP Error ${response.status} - Website menolak akses, coba lagi nanti`);
            }

            const data = response.data;
            
            // Validate response data more thoroughly
            if (!data) {
                throw new Error('Response data kosong dari server');
            }
            if (typeof data !== 'object') {
                throw new Error('Response data tidak valid (bukan JSON object)');
            }
            if (!data.id) {
                throw new Error('Gallery ID tidak ditemukan dalam response');
            }
            if (!data.title) {
                throw new Error('Gallery title tidak ditemukan');
            }

        // Extract data from API response
        const title = data.title?.english || data.title?.pretty || data.title?.japanese || 'Unknown Title';
        const subtitle = data.title?.japanese || '';
        
        // Extract tags by type
        const extractTagsByType = (type) => {
            if (!data.tags || !Array.isArray(data.tags)) return [];
            return data.tags
                .filter(tag => tag.type === type)
                .map(tag => ({
                    name: tag.name,
                    count: tag.count ? tag.count.toString() : 'N/A'
                }));
        };

        const artists = extractTagsByType('artist');
        const parodies = extractTagsByType('parody'); 
        const characters = extractTagsByType('character');
        const tags = extractTagsByType('tag');
        const languages = extractTagsByType('language');
        const categories = extractTagsByType('category');

        // Extract pages
        const pages = data.num_pages ? data.num_pages.toString() : '0';

        // Extract upload date
        let uploadDate = 'Unknown';
        if (data.upload_date) {
            const date = new Date(data.upload_date * 1000);
            uploadDate = date.toLocaleDateString('id-ID');
        }

        // Extract favorites count
        const favCount = data.num_favorites ? data.num_favorites.toString() : '0';

        // Provide better fallback data
        const finalArtists = artists.length > 0 ? artists : [{ name: 'Unknown Artist', count: 'N/A' }];
        const finalParodies = parodies.length > 0 ? parodies : [{ name: 'Original Work', count: 'N/A' }];
        const finalCharacters = characters.length > 0 ? characters : [{ name: 'Original Characters', count: 'N/A' }];
        const finalTags = tags.length > 0 ? tags : [{ name: 'General', count: 'N/A' }];
        const finalLanguages = languages.length > 0 ? languages : [{ name: 'Unknown Language', count: 'N/A' }];
        const finalCategories = categories.length > 0 ? categories : [{ name: 'Doujinshi', count: 'N/A' }];

        const result = {
            success: true,
            code: data.id ? data.id.toString() : code,
            title: title,
            subtitle: subtitle || '',
            artists: finalArtists,
            parodies: finalParodies,
            characters: finalCharacters,
            tags: finalTags,
            languages: finalLanguages,
            categories: finalCategories,
            pages: pages,
            uploadDate: uploadDate,
            favorites: favCount,
            mediaId: data.media_id,
            images: data.images,
            scrapedAt: new Date().toISOString()
        };
        
        console.log(`Successfully scraped gallery ${code}: ${title}`);
        return result;

            break; // Success, exit retry loop
            
        } catch (error) {
            console.error(`Attempt ${attempt + 1} failed:`, error.message);
            
            if (attempt === retries - 1) {
                // Final attempt failed
                return {
                    success: false,
                    error: error.message,
                    code: code,
                    attempts: retries
                };
            }
            
            // Wait before next retry with exponential backoff
            const backoffTime = Math.min(2000 * Math.pow(1.5, attempt) + Math.random() * 1000, 10000);
            console.log(`Waiting ${backoffTime}ms before retry...`);
            await new Promise(resolve => setTimeout(resolve, backoffTime));
        }
    }
    
    // This should not be reached due to break statement, but keeping for safety
    return {
        success: false,
        error: 'Unexpected error in retry loop',
        code: code,
        attempts: retries
    };
}

// Format number with K notation
function formatCount(count) {
    const num = parseInt(count) || 0;
    if (num >= 1000) {
        return Math.floor(num / 1000) + 'K';
    }
    return num.toString();
}

// Handler utama untuk fitur .nhentai
let handler = async (m, { conn, args }) => {
    try {
        const config = loadConfig();
        
        // Check access permission
        if (!checkAccess(m, config)) {
            return m.reply('❌ *Akses Ditolak!*\\n\\nAnda tidak memiliki izin untuk menggunakan fitur ini.');
        }
        
        // Determine if this is group usage for proper file delivery
        const isGroupUsage = m.chat.endsWith('@g.us');
        const targetChatForFiles = isGroupUsage ? m.sender : m.chat;

        // Warning message
        const warningMsg = `⚠️ *PERINGATAN KONTEN DEWASA* ⚠️

🔞 Fitur ini mengakses konten dewasa (18+)
🛡️ Gunakan dengan bijak dan tanggung jawab
📖 Pastikan Anda sudah cukup umur

💡 *Cara Penggunaan:*
• \`.nhentai [kode]\` - Info gallery berdasarkan kode
• \`.nhentai random\` - Dapatkan gallery random
• \`.nhentai dl [kode]\` - Download gallery sebagai PDF
• \`.nhentai dl random\` - Download gallery random sebagai PDF
• \`.nhentai search [kata kunci]\` - Cari gallery (dalam pengembangan)

⚙️ *Contoh:*
• \`.nhentai 123456\`
• \`.nhentai random\`
• \`.nhentai dl 123456\`
• \`.nhentai dl random\`
• \`.nhentai search vanilla\`

📥 *Catatan Download:*
• File PDF akan dikirim ke chat pribadi jika digunakan di grup
• Proses download membutuhkan waktu tergantung jumlah halaman

⚡ Ketik \`.nhentai agree\` untuk melanjutkan`;

        // Check if no args provided
        if (!args[0]) {
            return m.reply(warningMsg);
        }

        // Check agreement
        if (args[0] === 'agree') {
            return m.reply(`✅ *Persetujuan Diterima*

🔞 Anda telah setuju untuk menggunakan fitur nhentai dengan bijak.

💡 *Commands yang tersedia:*
• \`.nhentai [kode]\` - Dapatkan info gallery berdasarkan kode
• \`.nhentai random\` - Dapatkan gallery random
• \`.nhentai dl [kode]\` - Download gallery sebagai PDF
• \`.nhentai dl random\` - Download gallery random sebagai PDF
• \`.nhentai search [kata kunci]\` - Cari gallery berdasarkan kata kunci (dalam pengembangan)

📥 *Fitur Download:*
• File PDF dikirim ke chat pribadi jika command digunakan di grup
• Kualitas gambar dioptimalkan untuk ukuran file yang reasonable
• Progress download akan ditampilkan secara real-time

⚠️ *Catatan:*
• Fitur ini hanya untuk pengguna dewasa (18+)
• Gunakan dengan tanggung jawab
• Konten mungkin tidak sesuai untuk semua kalangan

🔄 Silakan gunakan command di atas untuk memulai.`);
        }

        // Handle download random command
        if (args[0] === 'dl' && args[1] === 'random') {
            // Send initial progress message with better animation
            let lastProgress = 0;
            let progressMessage = null;
            
            // Function to update progress with controlled frequency
            const updateProgress = async (progress, status, force = false) => {
                if (progress > lastProgress + 10 || force || progress === 100) {
                    lastProgress = progress;
                    const progressBar = '■'.repeat(Math.floor(progress / 5)) + '□'.repeat(20 - Math.floor(progress / 5));
                    const newContent = `🔄 *NHentai Downloader*\n\n📊 Progress: ${progress}% ${progressBar}\n${status}`;
                    
                    if (!progressMessage) {
                        // Send initial message
                        progressMessage = await conn.sendMessage(m.chat, { text: newContent }, { quoted: m });
                    } else {
                        // Edit existing message instead of sending new one
                        try {
                            await conn.sendMessage(m.chat, { text: newContent, edit: progressMessage.key });
                        } catch (editError) {
                            // If edit fails, send a new message as fallback
                            progressMessage = await conn.sendMessage(m.chat, { text: newContent }, { quoted: m });
                        }
                    }
                }
            };
            
            await updateProgress(5, '🎯 Mencari gallery random untuk download...', true);
            
            try {
                // Generate random code and find valid gallery with improved search
                let validGalleryInfo = null;
                let attempts = 0;
                const maxAttempts = 8; // Increased attempts
                const usedCodes = new Set(); // Track used codes to avoid duplicates
                
                // Generate smarter random codes (higher chance in active ranges)
                const generateSmartRandomCode = () => {
                    // 70% chance to pick from active range (300k-450k), 30% from older range
                    if (Math.random() < 0.7) {
                        return Math.floor(Math.random() * 150000) + 300000; // 300k-450k
                    } else {
                        return Math.floor(Math.random() * 200000) + 100000; // 100k-300k
                    }
                };
                
                while (!validGalleryInfo && attempts < maxAttempts) {
                    attempts++;
                    
                    // Generate unique random code
                    let randomCode;
                    let codeAttempts = 0;
                    do {
                        randomCode = generateSmartRandomCode();
                        codeAttempts++;
                    } while (usedCodes.has(randomCode) && codeAttempts < 10);
                    
                    usedCodes.add(randomCode);
                    
                    console.log(`Random search attempt ${attempts}/${maxAttempts}: trying code ${randomCode}`);
                    
                    // Try to get gallery info with reduced retries for speed
                    const galleryInfo = await getNhentaiInfo(randomCode.toString(), 2);
                    
                    if (galleryInfo.success) {
                        // Validate gallery has minimum content
                        const pageCount = parseInt(galleryInfo.pages) || 0;
                        if (pageCount >= 5) { // Minimum 5 pages to be considered valid
                            validGalleryInfo = galleryInfo;
                            console.log(`Found valid random gallery: ${randomCode} with ${pageCount} pages`);
                            break;
                        } else {
                            console.log(`Gallery ${randomCode} too short (${pageCount} pages), continuing search...`);
                        }
                    }
                    
                    // Update search progress less frequently
                    if (attempts % 2 === 0 || attempts === maxAttempts) {
                        await updateProgress(Math.floor((attempts / maxAttempts) * 15), `🔍 Mencari gallery random...\n⏳ Attempt ${attempts}/${maxAttempts}`, true);
                    }
                    
                    // Add small delay between attempts to avoid hammering the server
                    if (attempts < maxAttempts) {
                        await new Promise(resolve => setTimeout(resolve, 500));
                    }
                }
                
                if (!validGalleryInfo) {
                    await updateProgress(100, `❌ *Gagal menemukan gallery random!*\n\n🔍 *Dicoba:* ${attempts} gallery berbeda\n💡 *Solusi:*\n• Coba lagi (server mungkin sibuk)\n• Gunakan kode manual dengan \`.nhentai [kode]\`\n• Coba di waktu yang berbeda`, true);
                    return;
                }
                
                // Update progress - gallery found
                await updateProgress(20, `📚 ${validGalleryInfo.title.substring(0, 35)}...\n🔢 Code: ${validGalleryInfo.code} | 📄 Pages: ${validGalleryInfo.pages}\n\n⏳ Mempersiapkan PDF generator...`, true);
                
                // Initialize PDF
                const doc = new PDFDocument({ margin: 50 });
                const pdfChunks = [];
                
                doc.on('data', chunk => pdfChunks.push(chunk));
                
                // Add title page
                doc.fontSize(18).text(validGalleryInfo.title, { align: 'center' });
                doc.fontSize(12);
                doc.text(`\nRandom Code: ${validGalleryInfo.code}`, { align: 'center' });
                doc.text(`Pages: ${validGalleryInfo.pages}`);
                doc.text(`Artists: ${validGalleryInfo.artists.map(a => a.name).join(', ')}`);
                doc.text(`Tags: ${validGalleryInfo.tags.slice(0, 5).map(t => t.name).join(', ')}`);
                doc.addPage();
                
                // Update progress - PDF initialized
                await updateProgress(30, `📚 ${validGalleryInfo.title.substring(0, 35)}...\n📄 PDF initialized\n⬇️ Mulai download gambar...`, true);
                
                // Download images
                const totalPages = parseInt(validGalleryInfo.pages);
                const images = validGalleryInfo.images;
                
                if (!images || !images.pages || !validGalleryInfo.mediaId) {
                    throw new Error('Data gambar tidak tersedia dari API');
                }
                
                let downloadedPages = 0;
                const progressStart = 30;
                const progressEnd = 90;
                
                for (let i = 0; i < Math.min(totalPages, images.pages.length); i++) {
                    try {
                        const pageInfo = images.pages[i];
                        const imageUrl = getImageUrl(validGalleryInfo.mediaId, i + 1, pageInfo.t);
                        
                        // Download image
                        const imageBuffer = await downloadImage(imageUrl);
                        
                        // Add to PDF
                        try {
                            const img = await sharp(imageBuffer)
                                .resize(500, null, { 
                                    fit: 'inside',
                                    withoutEnlargement: true 
                                })
                                .jpeg({ quality: 80 })
                                .toBuffer();
                                
                            doc.image(img, {
                                fit: [500, 700],
                                align: 'center',
                                valign: 'center'
                            });
                            
                            if (i < totalPages - 1) doc.addPage();
                        } catch (imageError) {
                            console.error(`Error processing image ${i + 1}:`, imageError);
                            doc.text(`[Image ${i + 1} - Error loading]`, { align: 'center' });
                            if (i < totalPages - 1) doc.addPage();
                        }
                        
                        downloadedPages++;
                        
                        // Update progress with controlled frequency for smooth animation
                        const progress = Math.floor(progressStart + (downloadedPages / totalPages) * (progressEnd - progressStart));
                        await updateProgress(progress, `📚 ${validGalleryInfo.title.substring(0, 35)}...\n⬇️ Downloaded: ${downloadedPages}/${totalPages} pages\n🖼️ Processing images...`);
                        
                        // Delay to avoid rate limiting
                        await new Promise(resolve => setTimeout(resolve, 200));
                        
                    } catch (pageError) {
                        console.error(`Error downloading page ${i + 1}:`, pageError);
                        doc.text(`[Page ${i + 1} - Download failed]`, { align: 'center' });
                        if (i < totalPages - 1) doc.addPage();
                        downloadedPages++;
                    }
                }
                
                // Finalize PDF
                await updateProgress(90, `📚 ${validGalleryInfo.title.substring(0, 35)}...\n📄 Finalizing PDF...\n⚡ Almost done!`, true);
                
                doc.end();
                
                // Wait for PDF to be completed
                const pdfBuffer = await new Promise((resolve) => {
                    doc.on('end', () => {
                        resolve(Buffer.concat(pdfChunks));
                    });
                });
                
                // Update progress - PDF ready
                await updateProgress(95, `📚 ${validGalleryInfo.title.substring(0, 35)}...\n📤 Uploading PDF...\n⚡ Preparing to send!`, true);
                
                // Send PDF file
                const fileName = `RANDOM_${validGalleryInfo.code}_${validGalleryInfo.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 25)}.pdf`;
                
                // Determine where to send the PDF - if used in group, send to private chat
                const sendToChat = m.chat.endsWith('@g.us') ? m.sender : m.chat;
                const isGroupUsage = m.chat.endsWith('@g.us');
                
                await conn.sendMessage(sendToChat, {
                    document: pdfBuffer,
                    fileName: fileName,
                    mimetype: 'application/pdf',
                    caption: `🎲 *NHentai Random Download Complete!*\n\n📚 *Title:* ${validGalleryInfo.title}\n🔢 *Random Code:* ${validGalleryInfo.code}\n📄 *Pages:* ${downloadedPages}\n📁 *File:* ${fileName}\n\n🎯 *Random Gallery Success!*\n🔞 *Peringatan:* Konten dewasa (18+)${isGroupUsage ? '\n\n📱 *File dikirim ke chat pribadi untuk privasi*' : ''}`
                });
                
                // Final success message
                await updateProgress(100, `✅ *Download Complete!*\n\n📚 ${validGalleryInfo.title.substring(0, 40)}...\n🔢 Code: ${validGalleryInfo.code} | 📄 Pages: ${downloadedPages}\n📁 PDF sent successfully!\n\n🎲 Random Downloader Complete!`, true);
                
            } catch (error) {
                console.error('NHentai Random Download Error:', error);
                return m.reply(`❌ *Random Download Failed!*\n\nError: ${error.message}\n\n💡 Tips:\n• Pastikan koneksi internet stabil\n• Coba lagi untuk mendapat gallery random lain\n• Server mungkin sedang sibuk`);
            }
            
            return;
        }
        
        // Handle download command
        if (args[0] === 'dl' || args[0] === 'download') {
            const dlCode = args[1];
            
            if (!dlCode || !/^\d+$/.test(dlCode)) {
                return m.reply('❌ *Format salah!*\n\nContoh: `.nhentai dl 123456`\nKode harus berupa angka.');
            }
            
            // Send initial progress message with better animation
            let lastProgress = 0;
            let progressMessage = null;
            
            // Function to update progress with controlled frequency
            const updateProgress = async (progress, status, force = false) => {
                if (progress > lastProgress + 10 || force || progress === 100) {
                    lastProgress = progress;
                    const progressBar = '■'.repeat(Math.floor(progress / 5)) + '□'.repeat(20 - Math.floor(progress / 5));
                    const newContent = `🔄 *NHentai Downloader*\n\n📊 Progress: ${progress}% ${progressBar}\n${status}`;
                    
                    if (!progressMessage) {
                        // Send initial message
                        progressMessage = await conn.sendMessage(m.chat, { text: newContent }, { quoted: m });
                    } else {
                        // Edit existing message instead of sending new one
                        try {
                            await conn.sendMessage(m.chat, { text: newContent, edit: progressMessage.key });
                        } catch (editError) {
                            // If edit fails, send a new message as fallback
                            progressMessage = await conn.sendMessage(m.chat, { text: newContent }, { quoted: m });
                        }
                    }
                }
            };
            
            await updateProgress(5, '⏳ Mempersiapkan download...', true);
            
            try {
                // Get gallery info first
                const galleryInfo = await getNhentaiInfo(dlCode);
                
                if (!galleryInfo.success) {
                    await updateProgress(100, `❌ *Gallery tidak ditemukan!*\n\nError: ${galleryInfo.error}\n\n💡 Pastikan kode gallery benar`, true);
                    return;
                }
                
                // Update progress - gallery info retrieved
                await updateProgress(15, `📚 ${galleryInfo.title.substring(0, 35)}...\n📄 Pages: ${galleryInfo.pages}\n⏳ Mempersiapkan PDF generator...`, true);
                
                // Initialize PDF
                const doc = new PDFDocument({ margin: 50 });
                const pdfChunks = [];
                
                doc.on('data', chunk => pdfChunks.push(chunk));
                
                // Add title page
                doc.fontSize(18).text(galleryInfo.title, { align: 'center' });
                doc.fontSize(12);
                doc.text(`\nCode: ${galleryInfo.code}`, { align: 'center' });
                doc.text(`Pages: ${galleryInfo.pages}`);
                doc.text(`Artists: ${galleryInfo.artists.map(a => a.name).join(', ')}`);
                doc.text(`Tags: ${galleryInfo.tags.slice(0, 5).map(t => t.name).join(', ')}`);
                doc.addPage();
                
                // Update progress - PDF initialized
                await updateProgress(25, `📚 ${galleryInfo.title.substring(0, 35)}...\n📄 PDF initialized\n⬇️ Mulai download gambar...`, true);
                
                // Download images
                const totalPages = parseInt(galleryInfo.pages);
                const images = galleryInfo.images;
                
                if (!images || !images.pages || !galleryInfo.mediaId) {
                    throw new Error('Data gambar tidak tersedia dari API');
                }
                
                let downloadedPages = 0;
                const progressStart = 25;
                const progressEnd = 90;
                
                for (let i = 0; i < Math.min(totalPages, images.pages.length); i++) {
                    try {
                        const pageInfo = images.pages[i];
                        const imageUrl = getImageUrl(galleryInfo.mediaId, i + 1, pageInfo.t);
                        
                        // Download image
                        const imageBuffer = await downloadImage(imageUrl);
                        
                        // Add to PDF
                        try {
                            const img = await sharp(imageBuffer)
                                .resize(500, null, { 
                                    fit: 'inside',
                                    withoutEnlargement: true 
                                })
                                .jpeg({ quality: 80 })
                                .toBuffer();
                                
                            doc.image(img, {
                                fit: [500, 700],
                                align: 'center',
                                valign: 'center'
                            });
                            
                            if (i < totalPages - 1) doc.addPage();
                        } catch (imageError) {
                            console.error(`Error processing image ${i + 1}:`, imageError);
                            doc.text(`[Image ${i + 1} - Error loading]`, { align: 'center' });
                            if (i < totalPages - 1) doc.addPage();
                        }
                        
                        downloadedPages++;
                        
                        // Update progress with controlled frequency for smooth animation
                        const progress = Math.floor(progressStart + (downloadedPages / totalPages) * (progressEnd - progressStart));
                        await updateProgress(progress, `📚 ${galleryInfo.title.substring(0, 35)}...\n⬇️ Downloaded: ${downloadedPages}/${totalPages} pages\n🖼️ Processing images...`);
                        
                        // Delay to avoid rate limiting
                        await new Promise(resolve => setTimeout(resolve, 200));
                        
                    } catch (pageError) {
                        console.error(`Error downloading page ${i + 1}:`, pageError);
                        doc.text(`[Page ${i + 1} - Download failed]`, { align: 'center' });
                        if (i < totalPages - 1) doc.addPage();
                        downloadedPages++;
                    }
                }
                
                // Finalize PDF
                await updateProgress(90, `📚 ${galleryInfo.title.substring(0, 35)}...\n📄 Finalizing PDF...\n⚡ Almost done!`, true);
                
                doc.end();
                
                // Wait for PDF to be completed
                const pdfBuffer = await new Promise((resolve) => {
                    doc.on('end', () => {
                        resolve(Buffer.concat(pdfChunks));
                    });
                });
                
                // Update progress - PDF ready
                await updateProgress(95, `📚 ${galleryInfo.title.substring(0, 35)}...\n📤 Uploading PDF...\n⚡ Preparing to send!`, true);
                
                // Send PDF file
                const fileName = `${galleryInfo.code}_${galleryInfo.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30)}.pdf`;
                
                // Determine where to send the PDF - if used in group, send to private chat
                const sendToChat = m.chat.endsWith('@g.us') ? m.sender : m.chat;
                const isGroupUsage = m.chat.endsWith('@g.us');
                
                await conn.sendMessage(sendToChat, {
                    document: pdfBuffer,
                    fileName: fileName,
                    mimetype: 'application/pdf',
                    caption: `✅ *NHentai Download Complete!*\n\n📚 *Title:* ${galleryInfo.title}\n🔢 *Code:* ${galleryInfo.code}\n📄 *Pages:* ${downloadedPages}\n📁 *File:* ${fileName}\n\n🔞 *Peringatan:* Konten dewasa (18+)${isGroupUsage ? '\n\n📱 *File dikirim ke chat pribadi untuk privasi*' : ''}`
                });
                
                // Final success message
                await updateProgress(100, `✅ *Download Complete!*\n\n📚 ${galleryInfo.title.substring(0, 40)}...\n🔢 Code: ${galleryInfo.code} | 📄 Pages: ${downloadedPages}\n📁 PDF sent successfully!\n\n🎉 NHentai Downloader Complete!`, true);
                
            } catch (error) {
                console.error('NHentai Download Error:', error);
                return m.reply(`❌ *Download Failed!*\n\nError: ${error.message}\n\n💡 Tips:\n• Pastikan koneksi internet stabil\n• Coba dengan gallery yang lebih kecil\n• Gallery mungkin tidak tersedia`);
            }
            
            return;
        }
        
        // Handle random command
        if (args[0] === 'random') {
            const loadingRandom = await m.reply('🎲 *Mengambil gallery random...*\n\n⏳ Sedang mencari code acak...');
            
            // Generate random code between 1 and 400000 (approximate range)
            const randomCode = Math.floor(Math.random() * 400000) + 1;
            const randomGalleryInfo = await getNhentaiInfo(randomCode.toString());
            
            if (!randomGalleryInfo.success) {
                // Try a few more times with different codes
                for (let i = 0; i < 3; i++) {
                    const newRandomCode = Math.floor(Math.random() * 400000) + 1;
                    const retryInfo = await getNhentaiInfo(newRandomCode.toString());
                    if (retryInfo.success) {
                        const randomResponseMsg = `🎲 *NH Random Gallery* 🎲\n\n🔢 *Kode:* ${retryInfo.code}\n📖 *Judul:* ${retryInfo.title}\n${retryInfo.subtitle ? `📝 *Subtitle:* ${retryInfo.subtitle}` : ''}\n\n👨‍🎨 *Artists:* ${retryInfo.artists.map(a => a.name).join(', ')}\n🎭 *Parodies:* ${retryInfo.parodies.map(p => p.name).join(', ')}\n👥 *Characters:* ${retryInfo.characters.map(c => c.name).join(', ')}\n\n🏷️ *Tags:* ${retryInfo.tags.slice(0, 5).map(t => `${t.name} (${formatCount(t.count)})`).join(', ')}${retryInfo.tags.length > 5 ? '...' : ''}\n\n🌐 *Language:* ${retryInfo.languages.map(l => l.name).join(', ')}\n📂 *Category:* ${retryInfo.categories.map(c => c.name).join(', ')}\n\n📄 *Pages:* ${retryInfo.pages}\n📅 *Upload:* ${retryInfo.uploadDate}\n❤️ *Favorites:* ${formatCount(retryInfo.favorites)}\n\n🔗 *Link:* nhentai.net/g/${retryInfo.code}/\n\n🎲 *Random Gallery Found!*\n⚠️ *Peringatan:* Konten ini untuk dewasa (18+)`;
                        return m.reply(randomResponseMsg);
                    }
                }
                return m.reply('❌ *Gagal mendapatkan gallery random!*\n\nCoba lagi dalam beberapa saat.');
            }
            
            const randomResponseMsg = `🎲 *NH Random Gallery* 🎲\n\n🔢 *Kode:* ${randomGalleryInfo.code}\n📖 *Judul:* ${randomGalleryInfo.title}\n${randomGalleryInfo.subtitle ? `📝 *Subtitle:* ${randomGalleryInfo.subtitle}` : ''}\n\n👨‍🎨 *Artists:* ${randomGalleryInfo.artists.map(a => a.name).join(', ')}\n🎭 *Parodies:* ${randomGalleryInfo.parodies.map(p => p.name).join(', ')}\n👥 *Characters:* ${randomGalleryInfo.characters.map(c => c.name).join(', ')}\n\n🏷️ *Tags:* ${randomGalleryInfo.tags.slice(0, 5).map(t => `${t.name} (${formatCount(t.count)})`).join(', ')}${randomGalleryInfo.tags.length > 5 ? '...' : ''}\n\n🌐 *Language:* ${randomGalleryInfo.languages.map(l => l.name).join(', ')}\n📂 *Category:* ${randomGalleryInfo.categories.map(c => c.name).join(', ')}\n\n📄 *Pages:* ${randomGalleryInfo.pages}\n📅 *Upload:* ${randomGalleryInfo.uploadDate}\n❤️ *Favorites:* ${formatCount(randomGalleryInfo.favorites)}\n\n🔗 *Link:* nhentai.net/g/${randomGalleryInfo.code}/\n\n🎲 *Random Gallery Found!*\n⚠️ *Peringatan:* Konten ini untuk dewasa (18+)`;
            return m.reply(randomResponseMsg);
        }

        // Handle search command
        if (args[0] === 'search') {
            if (!args[1]) {
                return m.reply('❌ *Kata kunci pencarian tidak ditemukan!*\\n\\nContoh: `.nhentai search vanilla`');
            }

            const searchQuery = args.slice(1).join(' ');
            return m.reply(`🔍 *Pencarian Gallery*\\n\\n🔑 Kata Kunci: "${searchQuery}"\\n\\n⚠️ Fitur pencarian dalam pengembangan.\\nSilakan gunakan kode gallery langsung.\\n\\nContoh: \`.nhentai 123456\``);
        }

        // Handle gallery code
        const code = args[0];
        
        // Validate code
        if (!/^\d+$/.test(code)) {
            return m.reply('❌ *Format kode salah!*\\n\\nKode harus berupa angka.\\nContoh: `.nhentai 123456`');
        }

        // Send loading message
        await m.reply('🔄 *Mengambil informasi gallery...*\\n\\n⏳ Sedang memproses, mohon tunggu...');

        // Get gallery info
        const galleryInfo = await getNhentaiInfo(code);

        if (!galleryInfo.success) {
            return m.reply(`❌ *Gallery tidak ditemukan!*\\n\\nError: ${galleryInfo.error}\\n\\n💡 Tips:\\n• Pastikan kode gallery benar\\n• Coba lagi dalam beberapa saat\\n• Periksa koneksi internet`);
        }

        // Format response message with better layout and more info
        const responseMsg = `📚 *NHentai Gallery Info* 📚

🔢 *Kode:* ${galleryInfo.code}
📖 *Judul:* ${galleryInfo.title}
${galleryInfo.subtitle ? `📝 *Subtitle:* ${galleryInfo.subtitle}\n` : ''}
┌────────────────────────┐
│ 👨‍🎨 *Artists:* ${galleryInfo.artists.slice(0, 2).map(a => a.name).join(', ')}${galleryInfo.artists.length > 2 ? '...' : ''}
│ 🎭 *Parodies:* ${galleryInfo.parodies.slice(0, 2).map(p => p.name).join(', ')}${galleryInfo.parodies.length > 2 ? '...' : ''}
│ 👥 *Characters:* ${galleryInfo.characters.slice(0, 2).map(c => c.name).join(', ')}${galleryInfo.characters.length > 2 ? '...' : ''}
└────────────────────────┘

🏷️ *Top Tags:*
${galleryInfo.tags.slice(0, 6).map((t, i) => `${i + 1}. ${t.name} (${formatCount(t.count)})`).join('\n')}${galleryInfo.tags.length > 6 ? `\n+${galleryInfo.tags.length - 6} more tags...` : ''}

📊 *Details:*
• 🌐 Language: ${galleryInfo.languages.map(l => l.name).join(', ')}
• 📂 Category: ${galleryInfo.categories.map(c => c.name).join(', ')}
• 📄 Pages: ${galleryInfo.pages}
• 📅 Upload: ${galleryInfo.uploadDate}
• ❤️ Favorites: ${formatCount(galleryInfo.favorites)}

🔗 *Link:* nhentai.net/g/${galleryInfo.code}/

💡 *Tip:* Gunakan \`.nhentai dl ${galleryInfo.code}\` untuk download PDF
⚠️ *Peringatan:* Konten ini untuk dewasa (18+)`;

        return m.reply(responseMsg);

    } catch (error) {
        return m.reply(`❌ *Error NH System*\\n\\nTerjadi kesalahan: ${error.message}\\n\\n🔧 Silakan coba lagi atau hubungi admin jika masalah berlanjut.`);
    }
};

handler.help = ['nhentai'];
handler.tags = ['nsfw'];
handler.command = /^(nhentai|nh)$/i;
handler.owner = false;
// Remove conflicting restrictions - handle internally
handler.limit = false; // No usage limits

module.exports = handler;