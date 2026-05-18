// 🤖 ربات خودکار ارسال اخبار هوش مصنوعی به تلگرام
// نسخه نهایی برای Replit/Glitch - 24/7

const CONFIG = {
    BOT_TOKEN: "8848786569:AAEiMCG-b9rG6e1rgrih8LXWDba46ZkgiWc",
    CHAT_ID: "1953951548", // 👈 اینجا را تغییر دهید به Chat ID کانال یا @channel_username
    INTERVAL_MINUTES: 10,
    SUBREDDITS: ["artificial", "MachineLearning", "singularity", "OpenAI", "ChatGPT"],
    MIN_UPVOTES: 100
};

let sentPosts = new Set();

// ============ توابع Reddit ============
async function getRedditPosts(subreddit, sort = "hot", limit = 10) {
    try {
        const url = `https://www.reddit.com/r/${subreddit}/${sort}.json?limit=${limit}`;
        const response = await fetch(url, {
            headers: { 'User-Agent': 'TelegramAINewsBot/1.0' }
        });
        const data = await response.json();
        return data.data.children.map(child => child.data);
    } catch (error) {
        console.error(`❌ خطا در دریافت از r/${subreddit}:`, error.message);
        return [];
    }
}

// ============ توابع تلگرام ============
async function sendToTelegram(message) {
    const url = `https://api.telegram.org/bot${CONFIG.BOT_TOKEN}/sendMessage`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: CONFIG.CHAT_ID,
                text: message,
                parse_mode: 'HTML',
                disable_web_page_preview: false
            })
        });
        const result = await response.json();
        if (result.ok) {
            console.log("✅ پیام ارسال شد");
            return true;
        } else {
            console.error("❌ خطا:", result.description);
            return false;
        }
    } catch (error) {
        console.error("❌ خطای شبکه:", error.message);
        return false;
    }
}

// ============ انتخاب خبر ============
async function selectBestNews() {
    console.log("🔍 جستجوی خبر...");
    let allPosts = [];
    
    for (const subreddit of CONFIG.SUBREDDITS) {
        const posts = await getRedditPosts(subreddit, "hot", 10);
        allPosts = allPosts.concat(posts);
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    const validPosts = allPosts.filter(post => 
        post.score >= CONFIG.MIN_UPVOTES && 
        !sentPosts.has(post.id) &&
        !post.stickied
    );
    
    if (validPosts.length === 0) {
        return allPosts.sort((a, b) => b.score - a.score)[0];
    }
    
    validPosts.sort((a, b) => b.score - a.score);
    return validPosts[0];
}

// ============ فرمت پیام ============
function getTopicEmoji(title) {
    const t = title.toLowerCase();
    if (t.includes('gpt') || t.includes('openai')) return '🤖';
    if (t.includes('claude') || t.includes('anthropic')) return '🧠';
    if (t.includes('robot') || t.includes('figure')) return '🦾';
    if (t.includes('breakthrough') || t.includes('research')) return '🔬';
    if (t.includes('job') || t.includes('employment')) return '💼';
    if (t.includes('money') || t.includes('revenue')) return '💰';
    return '🚀';
}

function formatNumber(num) {
    return num >= 1000 ? (num / 1000).toFixed(1) + 'K' : num.toString();
}

function formatPersianNews(post) {
    const emoji = getTopicEmoji(post.title);
    return `${emoji} <b>${post.title}</b>

${post.selftext ? post.selftext.substring(0, 300) + '...' : 'برای مشاهده جزئیات بیشتر روی لینک کلیک کنید.'}

📊 <b>آمار ردیت:</b>
👍 ${formatNumber(post.score)} رای | 💬 ${post.num_comments} کامنت
🔥 ${Math.round(post.upvote_ratio * 100)}% نسبت مثبت

🔗 <a href="https://reddit.com${post.permalink}">مشاهده بحث کامل</a>

#هوش_مصنوعی #AI #تکنولوژی
⏰ ${new Date().toLocaleString('fa-IR')}`;
}

// ============ ارسال خبر ============
async function sendNewsUpdate() {
    console.log("\n" + "=".repeat(50));
    console.log(`📰 چرخه جدید: ${new Date().toLocaleString('fa-IR')}`);
    console.log("=".repeat(50));
    
    try {
        const post = await selectBestNews();
        if (!post) {
            console.log("❌ خبری یافت نشد");
            return;
        }
        
        console.log(`📌 ${post.title.substring(0, 50)}...`);
        console.log(`   Score: ${post.score} | Comments: ${post.num_comments}`);
        
        const message = formatPersianNews(post);
        const sent = await sendToTelegram(message);
        
        if (sent) {
            sentPosts.add(post.id);
            console.log(`✅ ارسال شد - مجموع: ${sentPosts.size}`);
            
            if (sentPosts.size > 1000) {
                sentPosts = new Set(Array.from(sentPosts).slice(-500));
            }
        }
    } catch (error) {
        console.error("❌ خطا:", error);
    }
    
    console.log(`⏳ خبر بعدی در ${CONFIG.INTERVAL_MINUTES} دقیقه...`);
}

// ============ وب سرور (برای Replit) ============
const http = require('http');
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`
        <html>
        <head>
            <title>AI News Bot</title>
            <meta http-equiv="refresh" content="300">
            <style>
                body { font-family: Arial; text-align: center; padding: 50px; background: #f0f0f0; }
                .container { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                h1 { color: #2196F3; }
                .status { color: #4CAF50; font-size: 20px; margin: 20px 0; }
                .info { color: #666; margin: 10px 0; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>🤖 ربات خبر هوش مصنوعی</h1>
                <div class="status">✅ ربات در حال اجرا است</div>
                <div class="info">⏰ آخرین بررسی: ${new Date().toLocaleString('fa-IR')}</div>
                <div class="info">📊 خبرهای ارسال شده: ${sentPosts.size}</div>
                <div class="info">⏱️ بازه زمانی: هر ${CONFIG.INTERVAL_MINUTES} دقیقه</div>
                <div class="info">📡 کانال: ${CONFIG.CHAT_ID}</div>
            </div>
        </body>
        </html>
    `);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🌐 وب سرور فعال در پورت ${PORT}`);
});

// ============ شروع ربات ============
async function main() {
    console.log("🚀 ربات خبر هوش مصنوعی شروع شد!");
    console.log(`📡 کانال: ${CONFIG.CHAT_ID}`);
    console.log(`⏱️  بازه: هر ${CONFIG.INTERVAL_MINUTES} دقیقه`);
    console.log(`📊 حداقل آپ‌وت: ${CONFIG.MIN_UPVOTES}`);
    console.log("=".repeat(50) + "\n");
    
    await sendNewsUpdate();
    
    setInterval(async () => {
        await sendNewsUpdate();
    }, CONFIG.INTERVAL_MINUTES * 60 * 1000);
}

main().catch(console.error);

process.on('SIGINT', () => {
    console.log("\n\n👋 ربات متوقف شد");
    process.exit(0);
});
