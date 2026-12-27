/**
 * NADU X BOT - WELCOME SYSTEM
 * Anime Purple Welcome Card
 */

const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

let Canvas;
try {
    Canvas = require("canvas");
} catch (e) {
    console.log("Canvas module not installed!");
}

const CACHE = path.join(__dirname, "cache");

async function getAvatar(uid, api) {
    try {
        const info = await api.getUserInfo(uid);
        const url = info[uid]?.thumbSrc;
        if (!url) return null;

        const response = await axios.get(url, {
            responseType: "arraybuffer"
        });

        return await Canvas.loadImage(Buffer.from(response.data));
    } catch (e) {
        return null;
    }
}

async function createWelcomeCard(user, group, number, api) {
    if (!Canvas) return null;

    const width = 1200;
    const height = 650;

    const canvas = Canvas.createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#100b2e");
    bg.addColorStop(0.5, "#39245d");
    bg.addColorStop(1, "#090817");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 150; i++) {
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.beginPath();
        ctx.arc(
            Math.random() * width,
            Math.random() * height,
            Math.random() * 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }

    ctx.fillStyle = "rgba(20,15,45,0.9)";
    ctx.beginPath();
    ctx.roundRect(45, 45, 1110, 560, 40);
    ctx.fill();

    ctx.strokeStyle = "#c59cff";
    ctx.lineWidth = 4;
    ctx.stroke();

    const avatar = await getAvatar(user.id, api);

    ctx.save();
    ctx.beginPath();
    ctx.arc(300, 310, 155, 0, Math.PI * 2);
    ctx.clip();

    if (avatar) {
        ctx.drawImage(avatar, 145, 155, 310, 310);
    } else {
        ctx.fillStyle = "#7546a8";
        ctx.fillRect(145, 155, 310, 310);
    }

    ctx.restore();

    ctx.textAlign = "left";

    ctx.fillStyle = "#d8baff";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("✦ A NEW SOUL HAS ARRIVED ✦", 550, 180);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 65px sans-serif";
    ctx.fillText(
        user.name.substring(0, 18),
        550,
        275
    );

    ctx.fillStyle = "#d5b8ff";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("WELCOME TO", 550, 355);

    ctx.font = "bold 34px sans-serif";
    ctx.fillText(group.substring(0, 28), 550, 410);

    ctx.fillStyle = "#ffffff";
    ctx.font = "25px sans-serif";
    ctx.fillText(`✧ MEMBER #${number}`, 550, 475);

    ctx.fillStyle = "#c9b3f5";
    ctx.font = "22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
        "BE KIND • MAKE FRIENDS • ENJOY YOUR STAY ♡",
        600,
        555
    );

    return canvas.toBuffer("image/png");
}

module.exports = {
    config: {
        name: "welcome",
        version: "2.0",
        author: "NADU X BOT",
        category: "events"
    },

    onStart: async ({ event, api, message, threadsData }) => {
        if (event.logMessageType !== "log:subscribe") return;

        const added = event.logMessageData.addedParticipants || [];

        for (const user of added) {
            const uid = String(user.userFbId || user.id);

            if (uid === String(api.getCurrentUserID())) {
                return message.send(
                    "🤖 Thanks for adding me!\nType help to see my commands."
                );
            }
        }

        const threadID = event.threadID;

        try {
            const info = await api.getThreadInfo(threadID);
            const threadData = await threadsData.get(threadID);

            const group = info.threadName || "Our Community";
            const members = info.participantIDs?.length || 0;

            for (const user of added) {
                const uid = String(user.userFbId || user.id);
                const name = user.fullName || user.name || "New Member";

                const card = await createWelcomeCard(
                    { id: uid, name },
                    group,
                    members,
                    api
                );

                const body =
                    `🎀 ── ୨୧ WELCOME ୨୧ ── 🎀\n\n` +
                    `👋 স্বাগতম ${name}!\n` +
                    `🏡 ${group} গ্রুপে তোমাকে স্বাগতম।\n` +
                    `👥 তুমি আমাদের ${members} নম্বর মেম্বার।\n` +
                    `💜 সবার সাথে বন্ধুত্ব করো।\n` +
                    `✨ ভালো সময় কাটাও!`;

                if (card) {
                    await fs.ensureDir(CACHE);

                    const file = path.join(
                        CACHE,
                        `welcome_${uid}_${Date.now()}.png`
                    );

                    await fs.writeFile(file, card);

                    await message.send({
                        body,
                        attachment: fs.createReadStream(file)
                    });

                    setTimeout(() => {
                        fs.unlink(file).catch(() => {});
                    }, 30000);
                } else {
                    await message.send(body);
                }
            }
        } catch (error) {
            console.log("WELCOME ERROR:", error);
        }
    }
};
