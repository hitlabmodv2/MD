const axios = require('axios');
const cheerio = require('cheerio');

// Hugging Face Spaces Scraper
class HuggingFaceSpaceScraper {
    constructor() {
        this.baseUrl = 'https://huggingface.co';
        this.apiUrl = 'https://huggingface.co/api';
        this.axiosInstance = axios.create({
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': 'https://huggingface.co/'
            },
            timeout: 30000
        });
    }

    // Search Hugging Face Spaces
    async searchSpaces(query, limit = 10) {
        try {
            const response = await this.axiosInstance.get(`${this.apiUrl}/spaces`, {
                params: {
                    search: query,
                    limit: limit,
                    sort: 'downloads',
                    direction: '-1'
                }
            });

            if (!response.data || !Array.isArray(response.data)) {
                throw new Error('Invalid API response format');
            }
            
            return response.data.map(space => ({
                id: space.id,
                author: space.author || space.id?.split('/')[0] || 'Unknown',
                title: space.cardData?.title || space.id?.split('/')[1] || 'Unknown Title',
                description: space.cardData?.short_description || space.description || 'No description available',
                likes: space.likes || 0,
                url: `${this.baseUrl}/spaces/${space.id}`,
                tags: space.tags || [],
                sdk: space.cardData?.sdk || space.sdk || 'unknown',
                status: space.runtime?.stage || 'unknown'
            }));
        } catch (error) {
            throw new Error(`Search failed: ${error.message}`);
        }
    }

    // Get popular/trending spaces
    async getTrendingSpaces(limit = 10) {
        try {
            const response = await this.axiosInstance.get(`${this.apiUrl}/spaces`, {
                params: {
                    limit: limit,
                    sort: 'downloads',
                    direction: '-1',
                    full: 'true'
                }
            });

            return response.data.map(space => ({
                id: space.id,
                author: space.author,
                title: space.cardData?.title || space.id.split('/')[1],
                description: space.cardData?.short_description || 'No description',
                likes: space.likes,
                url: `${this.baseUrl}/spaces/${space.id}`,
                tags: space.tags || [],
                sdk: space.cardData?.sdk || 'unknown'
            }));
        } catch (error) {
            // Fallback: try with basic parameters
            try {
                const fallbackResponse = await this.axiosInstance.get(`${this.apiUrl}/spaces`, {
                    params: {
                        limit: limit
                    }
                });
                
                if (!fallbackResponse.data || !Array.isArray(fallbackResponse.data)) {
                    throw new Error('No spaces data available');
                }
                
                return fallbackResponse.data.map(space => ({
                    id: space.id,
                    author: space.author || space.id?.split('/')[0] || 'Unknown',
                    title: space.cardData?.title || space.id?.split('/')[1] || 'Unknown Title',
                    description: space.cardData?.short_description || space.description || 'No description available',
                    likes: space.likes || 0,
                    url: `${this.baseUrl}/spaces/${space.id}`,
                    tags: space.tags || [],
                    sdk: space.cardData?.sdk || space.sdk || 'unknown'
                }));
            } catch (fallbackError) {
                throw new Error(`API fetch failed: ${error.message}`);
            }
        }
    }

    // Get space details
    async getSpaceDetails(spaceId) {
        try {
            const response = await this.axiosInstance.get(`${this.apiUrl}/spaces/${spaceId}`);
            const space = response.data;

            return {
                id: space.id,
                author: space.author,
                title: space.cardData?.title || space.id.split('/')[1],
                description: space.cardData?.short_description || 'No description',
                fullDescription: space.cardData?.description || '',
                likes: space.likes,
                downloads: space.downloads,
                url: `${this.baseUrl}/spaces/${space.id}`,
                tags: space.tags || [],
                sdk: space.cardData?.sdk || 'unknown',
                runtime: space.runtime || {},
                created: space.createdAt,
                updated: space.lastModified,
                status: space.runtime?.stage || 'unknown'
            };
        } catch (error) {
            throw new Error(`Space details fetch failed: ${error.message}`);
        }
    }

    // Try to interact with a Gradio space
    async interactWithGradioSpace(spaceId, inputs = []) {
        try {
            const spaceUrl = `${this.baseUrl}/spaces/${spaceId}`;
            
            // First, get the space page to find API endpoints
            const pageResponse = await this.axiosInstance.get(spaceUrl);
            const $ = cheerio.load(pageResponse.data);
            
            // Look for Gradio API endpoints
            const scriptTags = $('script').toArray();
            let apiEndpoint = null;
            
            for (const script of scriptTags) {
                const content = $(script).html();
                if (content && content.includes('gradio_api')) {
                    // Extract API endpoint from script
                    const match = content.match(/(?:https?:\/\/[^\/]+)?\/gradio_api/);
                    if (match) {
                        apiEndpoint = spaceUrl.replace('/spaces/', '/gradio_api/');
                        break;
                    }
                }
            }

            if (!apiEndpoint) {
                // Try standard Gradio endpoints
                apiEndpoint = `${spaceUrl}/api/predict`;
            }

            // Try to make a prediction
            const payload = {
                data: inputs,
                fn_index: 0
            };

            const response = await this.axiosInstance.post(apiEndpoint, payload, {
                timeout: 60000
            });

            return {
                success: true,
                data: response.data,
                endpoint: apiEndpoint
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                endpoint: null
            };
        }
    }

    // Get spaces by category/tag
    async getSpacesByTag(tag, limit = 10) {
        try {
            const response = await this.axiosInstance.get(`${this.apiUrl}/spaces`, {
                params: {
                    filter: tag,
                    limit: limit,
                    sort: 'downloads',
                    direction: '-1'
                }
            });

            return response.data.map(space => ({
                id: space.id,
                author: space.author,
                title: space.cardData?.title || space.id.split('/')[1],
                description: space.cardData?.short_description || 'No description',
                likes: space.likes,
                url: `${this.baseUrl}/spaces/${space.id}`,
                tags: space.tags || [],
                sdk: space.cardData?.sdk || 'unknown'
            }));
        } catch (error) {
            throw new Error(`Tag search failed: ${error.message}`);
        }
    }
}

// Main handler
let handler = async (m, { conn, args, usedPrefix }) => {
    try {
        const scraper = new HuggingFaceSpaceScraper();
        
        if (!args[0]) {
            return m.reply(`🤗 *HUGGING FACE SPACES SCRAPER* 🤗

📝 *Cara Penggunaan:*
• ${usedPrefix}hfspace search [query] - Cari spaces
• ${usedPrefix}hfspace trending - Spaces trending
• ${usedPrefix}hfspace details [space_id] - Detail space
• ${usedPrefix}hfspace tag [tag] - Spaces berdasar tag
• ${usedPrefix}hfspace interact [space_id] [input] - Coba interaksi

📋 *Contoh:*
• ${usedPrefix}hfspace search image generator
• ${usedPrefix}hfspace trending
• ${usedPrefix}hfspace details microsoft/DialoGPT-medium
• ${usedPrefix}hfspace tag computer-vision
• ${usedPrefix}hfspace interact some/space "hello world"

🔍 *Tags Populer:*
• computer-vision, nlp, audio, tabular
• image-generation, text-generation
• object-detection, image-classification`);
        }

        const command = args[0].toLowerCase();
        
        if (command === 'search') {
            if (!args[1]) {
                return m.reply('❌ Masukkan query pencarian!\nContoh: .hfspace search image generator');
            }
            
            await m.reply('🔍 *Mencari Hugging Face Spaces...*\n⏳ Mohon tunggu sebentar...');
            
            const query = args.slice(1).join(' ');
            const results = await scraper.searchSpaces(query, 8);
            
            if (results.length === 0) {
                return m.reply('❌ Tidak ada spaces ditemukan untuk query tersebut.');
            }
            
            let resultText = `🔍 *HASIL PENCARIAN: "${query}"*\n\n`;
            results.forEach((space, index) => {
                resultText += `${index + 1}. *${space.title}*\n`;
                resultText += `👤 Author: ${space.author}\n`;
                resultText += `📝 ${space.description}\n`;
                resultText += `💖 ${space.likes} likes\n`;
                resultText += `🔗 ${space.url}\n`;
                if (space.tags.length > 0) {
                    resultText += `🏷️ Tags: ${space.tags.slice(0, 3).join(', ')}\n`;
                }
                resultText += `\n`;
            });
            
            return m.reply(resultText);
            
        } else if (command === 'trending') {
            await m.reply('📈 *Mengambil Spaces Trending...*\n⏳ Mohon tunggu sebentar...');
            
            const results = await scraper.getTrendingSpaces(8);
            
            let resultText = `📈 *HUGGING FACE SPACES TRENDING*\n\n`;
            results.forEach((space, index) => {
                resultText += `${index + 1}. *${space.title}*\n`;
                resultText += `👤 Author: ${space.author}\n`;
                resultText += `📝 ${space.description}\n`;
                resultText += `💖 ${space.likes} likes\n`;
                resultText += `🔗 ${space.url}\n`;
                if (space.tags.length > 0) {
                    resultText += `🏷️ Tags: ${space.tags.slice(0, 3).join(', ')}\n`;
                }
                resultText += `\n`;
            });
            
            return m.reply(resultText);
            
        } else if (command === 'details') {
            if (!args[1]) {
                return m.reply('❌ Masukkan space ID!\nContoh: .hfspace details microsoft/DialoGPT-medium');
            }
            
            const spaceId = args.slice(1).join(' ');
            await m.reply('📋 *Mengambil Detail Space...*\n⏳ Mohon tunggu sebentar...');
            
            const details = await scraper.getSpaceDetails(spaceId);
            
            let detailText = `📋 *DETAIL HUGGING FACE SPACE*\n\n`;
            detailText += `🏷️ *Title:* ${details.title}\n`;
            detailText += `👤 *Author:* ${details.author}\n`;
            detailText += `📝 *Description:* ${details.description}\n`;
            detailText += `💖 *Likes:* ${details.likes}\n`;
            detailText += `📥 *Downloads:* ${details.downloads}\n`;
            detailText += `🛠️ *SDK:* ${details.sdk}\n`;
            detailText += `📊 *Status:* ${details.status}\n`;
            detailText += `📅 *Created:* ${new Date(details.created).toLocaleDateString()}\n`;
            detailText += `🔄 *Updated:* ${new Date(details.updated).toLocaleDateString()}\n`;
            detailText += `🔗 *URL:* ${details.url}\n`;
            
            if (details.tags.length > 0) {
                detailText += `🏷️ *Tags:* ${details.tags.join(', ')}\n`;
            }
            
            return m.reply(detailText);
            
        } else if (command === 'tag') {
            if (!args[1]) {
                return m.reply('❌ Masukkan tag!\nContoh: .hfspace tag computer-vision');
            }
            
            const tag = args[1];
            await m.reply(`🏷️ *Mencari Spaces dengan tag "${tag}"...*\n⏳ Mohon tunggu sebentar...`);
            
            const results = await scraper.getSpacesByTag(tag, 8);
            
            if (results.length === 0) {
                return m.reply(`❌ Tidak ada spaces ditemukan dengan tag "${tag}".`);
            }
            
            let resultText = `🏷️ *SPACES DENGAN TAG: "${tag}"*\n\n`;
            results.forEach((space, index) => {
                resultText += `${index + 1}. *${space.title}*\n`;
                resultText += `👤 Author: ${space.author}\n`;
                resultText += `📝 ${space.description}\n`;
                resultText += `💖 ${space.likes} likes\n`;
                resultText += `🔗 ${space.url}\n\n`;
            });
            
            return m.reply(resultText);
            
        } else if (command === 'interact') {
            if (!args[1]) {
                return m.reply('❌ Masukkan space ID!\nContoh: .hfspace interact some/space "input text"');
            }
            
            const spaceId = args[1];
            const input = args.slice(2).join(' ') || '';
            
            await m.reply(`🎯 *Mencoba Interaksi dengan Space...*\n📱 Space: ${spaceId}\n⏳ Mohon tunggu sebentar...`);
            
            const result = await scraper.interactWithGradioSpace(spaceId, [input]);
            
            if (result.success) {
                let responseText = `✅ *INTERAKSI BERHASIL*\n\n`;
                responseText += `📱 *Space:* ${spaceId}\n`;
                responseText += `🔗 *Endpoint:* ${result.endpoint}\n`;
                responseText += `📤 *Input:* ${input || 'No input'}\n`;
                responseText += `📥 *Response:* ${JSON.stringify(result.data, null, 2).substring(0, 500)}...\n`;
                
                return m.reply(responseText);
            } else {
                return m.reply(`❌ *INTERAKSI GAGAL*\n\n📱 Space: ${spaceId}\n🚫 Error: ${result.error}\n\n💡 *Tips:*\n• Pastikan space ID benar\n• Space mungkin private atau down\n• Coba dengan input yang berbeda`);
            }
            
        } else {
            return m.reply(`❌ Command tidak dikenal: ${command}\n\nGunakan: search, trending, details, tag, atau interact`);
        }
        
    } catch (error) {
        console.error('Hugging Face Spaces Error:', error);
        return m.reply(`❌ *ERROR*\n\n🚫 ${error.message}\n\n💡 *Tips:*\n• Periksa koneksi internet\n• Coba lagi dalam beberapa saat\n• Pastikan parameter command benar`);
    }
};

handler.help = ['hfspace', 'huggingface', 'hfspaces'];
handler.tags = ['tools', 'ai'];
handler.command = /^(hfspace|huggingface|hfspaces)$/i;
handler.limit = true;

module.exports = handler;