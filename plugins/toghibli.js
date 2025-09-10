const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

const ghibli = {
  api: {
    base: 'https://api.code12.cloud',
    endpoints: {
      paygate: (slug) => `/app/paygate-oauth${slug}`,
      ghibli: (slug) => `/app/v2/ghibli/user-image${slug}`,
    },
  },

  creds: {
    appId: 'DKTECH_GHIBLI_Dktechinc',
    secretKey: 'r0R5EKF4seRwqUIB8gLPdFvNmPm8rN63',
  },

  studios: [
    'ghibli-howl-moving-castle-anime',
    'ghibli-spirited-away-anime', 
    'ghibli-my-neighbor-totoro-anime',
    'ghibli-ponyo-anime',
    'ghibli-grave-of-fireflies-anime',
    'ghibli-princess-mononoke-anime',
    'ghibli-kaguya-anime',
  ],

  headers: {
    'user-agent': 'NB Android/1.0.0',
    'accept-encoding': 'gzip',
  },

  getStudioId: (id) => {
    if (typeof id === 'number' && ghibli.studios[id]) return ghibli.studios[id];
    if (typeof id === 'string' && ghibli.studios.includes(id)) return id;
    return null;
  },

  getNewToken: async () => {
    try {
      const url = `${ghibli.api.base}${ghibli.api.endpoints.paygate('/token')}`;

      const res = await axios.post(
        url,
        { 
          appId: ghibli.creds.appId, 
          secretKey: ghibli.creds.secretKey 
        },
        {
          headers: { 
            ...ghibli.headers, 
            'content-type': 'application/json'
          },
          validateStatus: () => true,
        }
      );

      if (res.status !== 200 || res.data?.status?.code !== '200') {
        return {
          success: false,
          code: res.status || 500,
          result: { 
            error: res.data?.status?.message || 'Gagal ambil tokennya bree 😂' 
          },
        };
      }

      const { token, tokenExpire, encryptionKey } = res.data.data;

      return { 
        success: true, 
        code: 200, 
        result: { 
          token, 
          tokenExpire, 
          encryptionKey
        }
      };
    } catch (err) {
      return { success: false, code: err?.response?.status || 500, result: { error: err.message } };
    }
  },

  getToken: async () => {
    return await ghibli.getNewToken();
  },

  generate: async ({ studio, filePath }) => {
    const studioId = ghibli.getStudioId(studio);
    if (!studioId) {
      return {
        success: false,
        code: 400,
        result: {
          error: `Studionya kudu pake index (0-${ghibli.studios.length - 1}) yak bree 🗿\n• Daftar: ${ghibli.studios.map((id, i) => `[${i}] ${id}`).join(', ')}`,
        },
      };
    }

    if (!filePath || filePath.trim() === '' || !fs.existsSync(filePath)) {
      return {
        success: false,
        code: 400,
        result: { 
          error: 'Imagenya kagak boleh kosong 🗿'
        },
      };
    }

    try {
      const toket = await ghibli.getToken();
      if (!toket.success) return toket;

      const { token } = toket.result;

      const form = new FormData();
      form.append('studio', studioId);
      form.append('file', fs.createReadStream(filePath), {
        filename: filePath.split('/').pop(),
        contentType: 'image/jpeg',
      });

      const url = `${ghibli.api.base}${ghibli.api.endpoints.ghibli('/edit-theme')}?uuid=1212`;

      const res = await axios.post(url, form, {
        headers: {
          ...form.getHeaders(),
          ...ghibli.headers,
          authorization: `Bearer ${token}`,
        },
        validateStatus: () => true,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });

      if (res.status !== 200 || res.data?.status?.code !== '200') {
        return {
          success: false,
          code: res.status || 500,
          result: { 
            error: res.data?.status?.message || res.data?.message || `Error ${res.status}`
          },
        };
      }

      const { imageId, imageUrl, imageOriginalLink } = res.data.data;
      return { 
        success: true, 
        code: 200, 
        result: { 
          imageId, 
          imageUrl, 
          imageOriginalLink
        }
      };
    } catch (err) {
      return { 
        success: false, 
        code: err?.response?.status || 500, 
        result: { 
          error: err.message
        }
      };
    }
  },
};

let handler = async (m, { conn, args }) => {
  try {
    const q = m.quoted ? m.quoted : m;
    const mime = (q.msg || q).mimetype || '';
    
    if (!mime.startsWith('image/')) {
      return m.reply(`🎨 *STUDIO GHIBLI CONVERTER* 🎨

📋 *Cara Penggunaan:*
Kirim atau reply gambar dengan caption:
\`.toghibli <studio_id>\`

🎭 *Studio ID Tersedia:*
\`0\` - Howl's Moving Castle
\`1\` - Spirited Away  
\`2\` - My Neighbor Totoro
\`3\` - Ponyo
\`4\` - Grave of the Fireflies
\`5\` - Princess Mononoke
\`6\` - The Tale of Princess Kaguya

💡 *Contoh:* \`.toghibli 1\` (untuk Spirited Away style)

🎨 Ubah foto Anda menjadi karya seni bergaya Studio Ghibli!`);
    }
    
    if (!args[0] || isNaN(parseInt(args[0])) || parseInt(args[0]) < 0 || parseInt(args[0]) > 6) {
      return m.reply(`❌ *STUDIO ID TIDAK VALID* ❌

🎭 *Studio ID harus 0-6:*

\`0\` - Howl's Moving Castle  
\`1\` - Spirited Away
\`2\` - My Neighbor Totoro
\`3\` - Ponyo
\`4\` - Grave of the Fireflies
\`5\` - Princess Mononoke
\`6\` - The Tale of Princess Kaguya

💡 *Contoh:* \`.toghibli 2\` (untuk Totoro style)`);
    }
    
    // Loading message
    await m.reply(`🎨 *MEMPROSES STUDIO GHIBLI...* 🎨

📸 Menganalisis gambar...
🎭 Studio: ${ghibli.studios[parseInt(args[0])].replace('ghibli-', '').replace('-anime', '').replace(/-/g, ' ').toUpperCase()}
⚡ Menerapkan filter Ghibli...
✨ Membuat karya seni...

⏳ Harap tunggu sebentar...`);
    
    const tempPath = `./tmp/ghibli_${Date.now()}.jpg`;
    
    // Ensure tmp directory exists
    if (!fs.existsSync('./tmp')) {
      fs.mkdirSync('./tmp', { recursive: true });
    }
    
    fs.writeFileSync(tempPath, await q.download());
    
    const result = await ghibli.generate({
      studio: parseInt(args[0]),
      filePath: tempPath
    });
    
    // Clean up temp file
    try {
      fs.unlinkSync(tempPath);
    } catch (e) {
      console.log('Failed to delete temp file:', e.message);
    }
    
    if (!result.success) {
      return m.reply(`❌ *GAGAL MEMPROSES GAMBAR* ❌

🔧 *Error:* ${result.result.error}

💡 *Kemungkinan Penyebab:*
• Koneksi internet tidak stabil
• Server API sedang sibuk
• Format gambar tidak didukung
• Ukuran gambar terlalu besar

🔄 *Solusi:*
• Coba lagi dalam beberapa menit
• Pastikan gambar berformat JPG/PNG
• Compress gambar jika terlalu besar

🎨 *Studio Ghibli Converter - Error Handler*`);
    }
    
    const studioName = ghibli.studios[parseInt(args[0])].replace('ghibli-', '').replace('-anime', '').replace(/-/g, ' ');
    const currentTime = new Date().toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long', 
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    await conn.sendMessage(m.chat, { 
      image: { url: result.result.imageUrl },
      caption: `🎨 *STUDIO GHIBLI ARTWORK* ✨

🎭 *Studio:* ${studioName.toUpperCase()}
📸 *Original by:* ${m.pushName || 'Unknown'}
📅 *Dibuat:* ${currentTime} WIB
🆔 *Image ID:* ${result.result.imageId}

🌟 *Hasil:* Gambar berhasil diubah menjadi style Studio Ghibli yang menawan!

💫 *Studio Ghibli Converter* 
_Bringing magic to your photos!_ ✨`
    }, { quoted: m });
    
  } catch (e) {
    console.error('Ghibli plugin error:', e);
    m.reply(`❌ *SISTEM ERROR* ❌

🔧 *Detail:* ${e.message}

💡 *Solusi:*
• Restart bot jika error berlanjut
• Hubungi admin jika masalah persisten
• Coba fitur lain terlebih dahulu

🎨 *Studio Ghibli System Error Handler*`);
  }
};

handler.help = ['toghibli'];
handler.command = ['toghibli', 'ghibli'];
handler.tags = ['tools'];
handler.limit = true;
handler.group = false;
handler.premium = false;
handler.owner = false;

module.exports = handler;