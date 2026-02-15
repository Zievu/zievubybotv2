require('dotenv').config();
const { Client, GatewayIntentBits, PermissionsBitField, EmbedBuilder } = require('discord.js');
const Database = require('better-sqlite3');

const db = new Database('database.db');

db.prepare(`
CREATE TABLE IF NOT EXISTS warns (
  userId TEXT PRIMARY KEY,
  count INTEGER DEFAULT 0
)
`).run();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

const PREFIX = "?";

client.once('ready', () => {
  console.log(`ZievuBot online jako ${client.user.tag}`);
});

client.on('messageCreate', async message => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // PING
  if (command === "ping") {
    return message.reply("Pong! 🏓");
  }

  // CLEAR
  if (command === "clear") {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages))
      return message.reply("Brak permisji.");

    const amount = parseInt(args[0]);
    if (!amount) return message.reply("Podaj liczbę.");

    await message.channel.bulkDelete(amount, true);
    message.channel.send(`Usunięto ${amount} wiadomości.`).then(msg => {
      setTimeout(() => msg.delete(), 3000);
    });
  }

  // WARN
  if (command === "warn") {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator))
      return message.reply("Brak permisji.");

    const user = message.mentions.users.first();
    if (!user) return message.reply("Oznacz użytkownika.");

    let data = db.prepare("SELECT * FROM warns WHERE userId = ?").get(user.id);

    if (!data) {
      db.prepare("INSERT INTO warns (userId, count) VALUES (?, ?)").run(user.id, 1);
      data = { count: 1 };
    } else {
      db.prepare("UPDATE warns SET count = count + 1 WHERE userId = ?").run(user.id);
      data.count++;
    }

    message.channel.send(`${user.username} ma teraz ${data.count}/3 warnów.`);

    if (data.count >= 3) {
      await message.guild.members.ban(user.id);
      message.channel.send(`${user.username} został zbanowany (3 warny).`);
      db.prepare("DELETE FROM warns WHERE userId = ?").run(user.id);
    }
  }

  // OGLOSZENIE
  if (command === "ogloszenie") {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator))
      return message.reply("Brak permisji.");

    const text = args.join(" ");
    if (!text) return message.reply("Podaj treść ogłoszenia.");

    const embed = new EmbedBuilder()
      .setTitle("📢 Ogłoszenie")
      .setDescription(text)
      .setColor("Red")
      .setTimestamp();

    message.channel.send({ embeds: [embed] });
  }
});

client.login(process.env.TOKEN);
