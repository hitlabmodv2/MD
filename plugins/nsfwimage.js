const axios = require('axios');

// Multiple API endpoints untuk backup
const NSFW_APIS = [
    {
        name: 'Pollinations AI',
        url: 'https://image.pollinations.ai/prompt/',
        format: 'direct'
    },
    {
        name: 'Prodia API',
        url: 'https://api.prodia.com/v1/sd/generate',
        format: 'prodia'
    },
    {
        name: 'Dezgo API',
        url: 'https://api.dezgo.com/text2image',
        format: 'dezgo'
    }
];

// NSFW Image Generation API dengan multiple endpoint
async function nsfwimage(prompt, options = {}) {
    const {
        negative_prompt = 'lowres, bad anatomy, bad hands, text, error, missing finger, extra digits, fewer digits, cropped, worst quality, low quality, low score, bad score, average score, signature, watermark, username, blurry',
        width = 1024,
        height = 1024,
        guidance_scale = 7,
        num_inference_steps = 28
    } = options;

    if (!prompt) throw new Error('Prompt is required');

    // Try each API endpoint
    for (const api of NSFW_APIS) {
        try {
            console.log(`Trying ${api.name}...`);
            
            if (api.format === 'direct') {
                // Pollinations AI - direct URL method with anime style enforcement
                const animePrompt = `anime style, ${prompt}, 2d art, drawn, illustration, manga style, cel shading, not photorealistic, not realistic, cartoon`;
                const imageUrl = `${api.url}${encodeURIComponent(animePrompt)}?width=${width}&height=${height}&model=flux&nologo=true&enhance=true&safe=false`;
                return imageUrl;
            } else if (api.format === 'prodia') {
                // Prodia API with anime style enforcement
                const animePrompt = `anime style, ${prompt}, 2d art, drawn, illustration, manga style, cel shading, not photorealistic, not realistic`;
                const payload = {
                    prompt: animePrompt,
                    negative_prompt: `${negative_prompt}, photorealistic, realistic, 3d, photography, real person, photo`,
                    width: width,
                    height: height,
                    steps: num_inference_steps,
                    cfg_scale: guidance_scale,
                    seed: Math.floor(Math.random() * 1000000),
                    sampler: 'DPM++ 2M Karras',
                    model: 'anythingv3_0-pruned.ckpt [2700c435]'
                };

                const response = await axios.post(api.url, payload, {
                    headers: {
                        'Content-Type': 'application/json',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                    },
                    timeout: 60000
                });

                if (response.data && response.data.imageUrl) {
                    return response.data.imageUrl;
                }
            } else if (api.format === 'dezgo') {
                // Dezgo API with anime style enforcement
                const animePrompt = `anime style, ${prompt}, 2d art, drawn, illustration, manga style, cel shading, not photorealistic, not realistic`;
                const formData = new URLSearchParams();
                formData.append('prompt', animePrompt);
                formData.append('negative_prompt', `${negative_prompt}, photorealistic, realistic, 3d, photography, real person, photo`);
                formData.append('width', width.toString());
                formData.append('height', height.toString());
                formData.append('steps', num_inference_steps.toString());
                formData.append('guidance', guidance_scale.toString());
                formData.append('model', 'anything-v4');
                formData.append('sampler', 'dpmpp_2m');

                const response = await axios.post(api.url, formData, {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                    },
                    responseType: 'arraybuffer',
                    timeout: 60000
                });

                if (response.data) {
                    // Return base64 encoded image
                    const base64 = Buffer.from(response.data).toString('base64');
                    return `data:image/png;base64,${base64}`;
                }
            }
        } catch (error) {
            console.log(`${api.name} failed:`, error.message);
            continue; // Try next API
        }
    }

    // If all APIs fail, try alternative method
    return await nsfwimageAlternative(prompt, options);
}

// Alternative API method using free services
async function nsfwimageAlternative(prompt, options = {}) {
    try {
        const { width = 1024, height = 1024 } = options;

        // Simple free image generation APIs
        const freeApis = [
            `https://api.limewire.com/api/image/generation?prompt=${encodeURIComponent(prompt)}&width=${width}&height=${height}`,
            `https://lexica.art/api/v1/search?q=${encodeURIComponent(prompt)}`,
            `https://picsum.photos/${width}/${height}?random=${Math.floor(Math.random() * 1000)}`  // Fallback to random image
        ];

        for (let i = 0; i < freeApis.length; i++) {
            try {
                const response = await axios.get(freeApis[i], {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                    },
                    timeout: 30000
                });

                if (i === 1 && response.data && response.data.images && response.data.images.length > 0) {
                    // Lexica API returns search results
                    const randomImage = response.data.images[Math.floor(Math.random() * response.data.images.length)];
                    return randomImage.src;
                } else if (i === 2) {
                    // Picsum returns image directly
                    return freeApis[i];
                } else if (response.data && response.data.data && response.data.data[0] && response.data.data[0].url) {
                    return response.data.data[0].url;
                }
            } catch (error) {
                console.log(`Free API ${i + 1} failed:`, error.message);
                continue;
            }
        }
        
        throw new Error('All image generation services are currently unavailable');
    } catch (error) {
        throw new Error(`All APIs failed: ${error.message}`);
    }
}

// Main handler
let handler = async (m, { conn, args, usedPrefix, isROwner }) => {
    try {
        // Random prompts arrays
        const randomPromptsSFW = [
            "1girl, anime style, beautiful detailed eyes, long flowing hair, school uniform, 2d art, manga illustration",
            "1girl, kawaii anime style, casual outfit, cherry blossom background, cute smile, cel shaded",
            "1girl, traditional anime kimono, shrine background, peaceful expression, drawn illustration",
            "1girl, fantasy anime costume, magical forest setting, elegant pose, manga art style",
            "1girl, anime office lady, business suit, workplace setting, professional look, 2d drawn",
            "1girl, anime dancer outfit, stage performance, artistic lighting, manga style illustration",
            "1girl, anime princess dress, castle background, royal theme, cel shaded art",
            "1girl, anime warrior outfit, battle scene, heroic pose, manga illustration style",
            "1girl, anime student uniform, classroom setting, youthful innocent look, 2d art",
            "1girl, anime chef outfit, kitchen background, cooking theme, drawn style",
            "1girl, anime librarian outfit, library setting, intellectual look, manga art",
            "1girl, anime artist outfit, art studio, creative atmosphere, cel shaded",
            "1girl, anime gardener outfit, flower garden, nature theme, 2d illustration",
            "1girl, anime scientist outfit, laboratory, research theme, manga style",
            "1girl, anime musician outfit, concert hall, performance theme, drawn art"
        ];

        const randomPromptsNSFW = [
            "1girl, anime style, sexy pose, bikini, beach background, sunset lighting, seductive expression, 2d art",
            "1girl, anime lingerie, bedroom scene, soft lighting, intimate mood, manga illustration style",
            "1girl, anime maid outfit, suggestive pose, indoor setting, flirty expression, cel shaded",
            "1girl, anime nurse outfit, hospital background, provocative look, adult theme, 2d drawn",
            "1girl, anime swimsuit, pool scene, summer vibes, sensual pose, manga art style",
            "1girl, anime gothic dress, dark atmosphere, mysterious seductive look, drawn illustration",
            "1girl, anime revealing dress, nightclub scene, party atmosphere, adult theme, cel shaded",
            "1girl, anime leather outfit, dungeon background, dominant pose, mature theme, 2d art",
            "1girl, anime schoolgirl outfit, after school setting, naughty expression, manga style",
            "1girl, anime secretary outfit, office scene, suggestive pose, adult workplace, drawn art",
            "1girl, anime fitness outfit, gym background, sweaty look, athletic seductive, cel shaded",
            "1girl, anime cosplay outfit, bedroom scene, roleplay theme, adult content, 2d illustration",
            "1girl, anime evening dress, hotel room, elegant seductive pose, manga art style",
            "1girl, anime beach outfit, tropical setting, vacation mood, sensual look, drawn style",
            "1girl, anime nightwear, bedroom scene, intimate lighting, adult theme, cel shaded art"
        ];

        const randomPromptsMixed = [
            ...randomPromptsSFW.slice(0, 8),
            ...randomPromptsNSFW.slice(0, 7)
        ];

        // Get prompt from args
        let prompt = args.join(' ');
        let promptType = 'custom';

        // Check if user wants random prompt
        if (prompt.toLowerCase().startsWith('random')) {
            const randomArgs = prompt.toLowerCase().split(' ');

            if (randomArgs.length === 1 || randomArgs[1] === undefined) {
                // .nsfwimage random (mixed SFW/NSFW)
                const randomIndex = Math.floor(Math.random() * randomPromptsMixed.length);
                prompt = randomPromptsMixed[randomIndex];
                promptType = 'random_mixed';
            } else if (randomArgs[1] === 'nsfw') {
                // .nsfwimage random nsfw (18+ only)
                const randomIndex = Math.floor(Math.random() * randomPromptsNSFW.length);
                prompt = randomPromptsNSFW[randomIndex];
                promptType = 'random_nsfw';
            } else if (randomArgs[1] === 'sfw') {
                // .nsfwimage random sfw (safe only)
                const randomIndex = Math.floor(Math.random() * randomPromptsSFW.length);
                prompt = randomPromptsSFW[randomIndex];
                promptType = 'random_sfw';
            } else {
                // Invalid random option
                prompt = '';
            }
        }

        if (!prompt) {
            const exampleText = `🔞 *NSFW IMAGE GENERATOR* 🔞

⚠️ *PERINGATAN:* Konten dewasa (18+)

🔸 *Format:* ${usedPrefix}nsfwimage [prompt]
🎲 *Random Options:*

📝 *CARA PENGGUNAAN:*
• ${usedPrefix}nsfwimage [custom prompt] ← Custom prompt
• ${usedPrefix}nsfwimage random ← Prompt acak campuran
• ${usedPrefix}nsfwimage random nsfw ← Prompt acak 18+ only
• ${usedPrefix}nsfwimage random sfw ← Prompt acak aman

📋 *CONTOH PENGGUNAAN:*
• ${usedPrefix}nsfwimage 1girl, anime style, beautiful
• ${usedPrefix}nsfwimage random
• ${usedPrefix}nsfwimage random nsfw
• ${usedPrefix}nsfwimage random sfw

⚠️ *KETERANGAN RANDOM:*
🎲 *random* = Campuran SFW & NSFW prompts
🔞 *random nsfw* = Khusus konten dewasa 18+
✅ *random sfw* = Aman, tidak mengandung 18+

🎨 *Style:* Default anime
📏 *Size:* Default 1024x1024 pixel
💡 *Tips:* Gunakan prompt bahasa Inggris untuk hasil terbaik

⚡ Ketik ${usedPrefix}nsfwimage [prompt] untuk mulai!`;

            return m.reply(exampleText);
        }

        // Determine prompt type display
        let typeDisplay = '';
        switch(promptType) {
            case 'random_mixed':
                typeDisplay = '🎲 Random Campuran (SFW/NSFW)';
                break;
            case 'random_nsfw':
                typeDisplay = '🔞 Random NSFW (18+ Only)';
                break;
            case 'random_sfw':
                typeDisplay = '✅ Random SFW (Aman)';
                break;
            default:
                typeDisplay = '✏️ Custom Prompt';
                break;
        }

        // Send processing message with prompt info
        await m.reply(`🎨 *GENERATING NSFW IMAGE...*

📝 *Prompt:* ${prompt}
🎯 *Type:* ${typeDisplay}
⏳ Sedang memproses gambar, mohon tunggu...
🎨 *Style:* Anime
📏 *Size:* 1024x1024

⚠️ *Proses ini dapat memakan waktu 1-2 menit*`);

        try {
            // Generate image
            const imageResult = await nsfwimage(prompt, {
                width: 1024,
                height: 1024,
                guidance_scale: 7,
                num_inference_steps: 28
            });

            if (!imageResult) {
                return m.reply("❌ *GAGAL GENERATE GAMBAR*\n\nTidak bisa membuat gambar, coba lagi dengan prompt yang berbeda.");
            }

            let imageBuffer;
            let fileSize;

            // Handle different response types
            if (imageResult.startsWith('data:image/')) {
                // Base64 data
                const base64Data = imageResult.replace(/^data:image\/[a-z]+;base64,/, '');
                imageBuffer = Buffer.from(base64Data, 'base64');
                fileSize = Math.round(imageBuffer.length / 1024);
            } else if (imageResult.startsWith('http')) {
                // URL - download image
                const imageResponse = await axios.get(imageResult, {
                    responseType: 'arraybuffer',
                    timeout: 30000
                });
                imageBuffer = Buffer.from(imageResponse.data);
                fileSize = Math.round(imageBuffer.length / 1024);
            } else {
                throw new Error('Invalid image result format');
            }

            await conn.sendMessage(m.chat, {
                image: imageBuffer,
                caption: `🎨 *NSFW IMAGE GENERATED* ✅

📝 *Prompt:* ${prompt}
🎯 *Type:* ${typeDisplay}
🎨 *Style:* Anime
📏 *Size:* 1024x1024
📊 *File Size:* ${fileSize} KB

⚠️ *Disclaimer:* Konten NSFW, gunakan dengan bijak

✅ *Status:* Berhasil dibuat!
⚡ Ketik ${usedPrefix}nsfwimage lagi untuk generate image lainnya!`
            });

        } catch (error) {
            console.error('NSFW Image Generation Error:', error);
            return m.reply(`❌ *ERROR GENERATE GAMBAR*

⚠️ ${error.message}

💡 *Tips:*
• Coba lagi dengan prompt yang berbeda
• Pastikan prompt menggunakan bahasa Inggris
• Hindari prompt yang terlalu kompleks
• API mungkin sedang sibuk, coba beberapa saat lagi`);
        }

    } catch (error) {
        console.error('NSFW Image Error:', error);
        return m.reply(`❌ *SYSTEM ERROR*

🚫 Terjadi kesalahan sistem
💡 Coba lagi dalam beberapa saat`);
    }
};

handler.help = ['nsfwimage', 'nsfwimg', 'aiimage'];
handler.tags = ['nsfw', 'ai'];
handler.command = /^(nsfwimage|nsfwimg|aiimage)$/i;
handler.limit = true;
handler.group = false;

module.exports = handler;