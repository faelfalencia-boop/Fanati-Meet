
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events
} = require("discord.js");

const { google } = require("googleapis");

const requiredEnv = [
  "DISCORD_TOKEN",
  "CLIENT_ID",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REDIRECT_URI",
  "GOOGLE_REFRESH_TOKEN"
];

const missing = requiredEnv.filter((key) => !process.env[key]);
if (missing.length) {
  console.error("Faltam estas variáveis no arquivo .env:", missing.join(", "));
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const command = new SlashCommandBuilder()
  .setName("provar-manto")
  .setDescription("Cria uma sala do Google Meet para a telagem neste ticket.");

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

oauth2Client.setCredentials({
  refresh_token: process.env.GOOGLE_REFRESH_TOKEN
});

const calendar = google.calendar({
  version: "v3",
  auth: oauth2Client
});

async function registerCommand() {
  const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

  const body = [command.toJSON()];

  if (process.env.GUILD_ID) {
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body }
    );
    console.log("Comando /provar-manto registrado no servidor de teste.");
  } else {
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body }
    );
    console.log("Comando /provar-manto registrado globalmente.");
  }
}

async function createMeet(title) {
  const start = new Date(Date.now() + 60 * 1000);
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  const response = await calendar.events.insert({
    calendarId: "primary",
    conferenceDataVersion: 1,
    requestBody: {
      summary: title,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
      conferenceData: {
        createRequest: {
          requestId: `fanati-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          conferenceSolutionKey: { type: "hangoutsMeet" }
        }
      }
    }
  });

  const event = response.data;
  const meetLink =
    event.hangoutLink ||
    event.conferenceData?.entryPoints?.find((entry) => entry.entryPointType === "video")?.uri;

  if (!meetLink) {
    throw new Error("O Google não retornou o link do Meet. Confira a configuração da API.");
  }

  return meetLink;
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Fanáti-Meet online como ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isChatInputCommand() && interaction.commandName === "provar-manto") {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "Use este comando dentro de um servidor.",
        ephemeral: true
      });
    }

    await interaction.deferReply();

    try {
      const meetLink = await createMeet(
        `Provar Manto - ${interaction.user.username}`
      );

      const embed = new EmbedBuilder()
        .setColor(0x2477D4)
        .setTitle("🎥 Sala de Telagem Criada")
        .setDescription(
          `A sala foi criada com sucesso!\n\n` +
          `**Responsável:** ${interaction.user}\n` +
          `**Canal:** ${interaction.channel}\n\n` +
          `Clique no botão abaixo para entrar na call.`
        )
        .setFooter({ text: "Fanáti-Meet • Fanáti-Cruz" })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel("Entrar na Call")
          .setStyle(ButtonStyle.Link)
          .setURL(meetLink)
          .setEmoji("📹")
      );

      await interaction.editReply({
        embeds: [embed],
        components: [row]
      });
    } catch (error) {
      console.error("Erro ao criar sala:", {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        details: error.response?.data
      });

      await interaction.editReply({
        content: "Não consegui criar a sala. Consulte os logs do bot para identificar o erro."
      });
    }
  }
});

async function start() {
  await registerCommand();
  await client.login(process.env.DISCORD_TOKEN);
}

start().catch((error) => {
  console.error("Falha ao iniciar o Fanáti-Meet:", error);
  process.exit(1);
});
