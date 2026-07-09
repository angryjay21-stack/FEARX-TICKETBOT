require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  AttachmentBuilder,
  REST,
  Routes,
  SlashCommandBuilder,
} = require('discord.js');

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId || !guildId) {
  console.error('Missing DISCORD_TOKEN, CLIENT_ID, or GUILD_ID in Railway variables.');
  process.exit(1);
}

const botName = process.env.BOT_NAME || 'TTKRZ V2 Tickets';

const TICKET_TYPES = {
  one_week: {
    label: '1 Week Key',
    emoji: '🗝️',
    categoryId: process.env.ONE_WEEK_CATEGORY_ID,
    channelPrefix: '1-week-key',
  },
  one_month: {
    label: '1 Month Key',
    emoji: '🗝️',
    categoryId: process.env.ONE_MONTH_CATEGORY_ID,
    channelPrefix: '1-month-key',
  },
  three_month: {
    label: '3 Month Key',
    emoji: '🗝️',
    categoryId: process.env.THREE_MONTH_CATEGORY_ID,
    channelPrefix: '3-month-key',
  },
  lifetime: {
    label: 'Lifetime Key',
    emoji: '💎',
    categoryId: process.env.LIFETIME_CATEGORY_ID,
    channelPrefix: 'lifetime-key',
  },
};

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  partials: [Partials.Channel],
});

function cleanName(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
}

async function deployCommands() {
  const commands = [
    new SlashCommandBuilder()
      .setName('ticketpanel')
      .setDescription('Send the TTKRZ V2 ticket panel')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .toJSON(),
  ];

  const rest = new REST({ version: '10' }).setToken(token);
  await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
  console.log('Slash commands deployed.');
}

function buildTicketPanel() {
  const logo = new AttachmentBuilder('./logo.png', { name: 'logo.png' });
  const tickets = new AttachmentBuilder('./tickets.png', { name: 'tickets.png' });

  const embed = new EmbedBuilder()
    .setAuthor({ name: botName, iconURL: 'attachment://logo.png' })
    .setTitle('Tickets')
    .setDescription('Select a ticket type from the dropdown menu\nbelow to open a ticket.')
    .setThumbnail('attachment://logo.png')
    .setImage('attachment://tickets.png')
    .setColor(0x00aaff);

  const menu = new StringSelectMenuBuilder()
    .setCustomId('ticket_select')
    .setPlaceholder('Select a key ticket type')
    .addOptions(
      Object.entries(TICKET_TYPES).map(([value, data]) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(data.label)
          .setValue(value)
          .setEmoji(data.emoji)
      )
    );

  return {
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(menu)],
    files: [logo, tickets],
  };
}

async function createTicket(interaction, key) {
  const data = TICKET_TYPES[key];

  if (!data || !data.categoryId) {
    return interaction.reply({
      content: 'This ticket type is not configured yet. Add the category ID in Railway variables.',
      ephemeral: true,
    });
  }

  const existing = interaction.guild.channels.cache.find(
    (channel) =>
      channel.parentId === data.categoryId &&
      channel.topic &&
      channel.topic.includes(`Ticket Owner: ${interaction.user.id}`)
  );

  if (existing) {
    return interaction.reply({
      content: `You already have an open ${data.label} ticket: ${existing}`,
      ephemeral: true,
    });
  }

  const staffRoleId = process.env.STAFF_ROLE_ID;
  const overwrites = [
    {
      id: interaction.guild.id,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    {
      id: interaction.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
      ],
    },
    {
      id: client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
      ],
    },
  ];

  if (staffRoleId) {
    overwrites.push({
      id: staffRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
      ],
    });
  }

  const channel = await interaction.guild.channels.create({
    name: `${data.channelPrefix}-${cleanName(interaction.user.username)}`,
    type: ChannelType.GuildText,
    parent: data.categoryId,
    topic: `${data.label} | Ticket Owner: ${interaction.user.id}`,
    permissionOverwrites: overwrites,
  });

  const closeButton = new ButtonBuilder()
    .setCustomId('close_ticket')
    .setLabel('Close Ticket')
    .setEmoji('🔒')
    .setStyle(ButtonStyle.Danger);

  const embed = new EmbedBuilder()
    .setTitle(`${data.label} Ticket`)
    .setDescription(`Hey ${interaction.user}, staff will help you shortly.\n\nPlease explain what you need for your **${data.label}**.`)
    .setColor(0x00aaff)
    .setThumbnail('attachment://logo.png');

  await channel.send({
    content: `${interaction.user}${staffRoleId ? ` <@&${staffRoleId}>` : ''}`,
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(closeButton)],
    files: [new AttachmentBuilder('./logo.png', { name: 'logo.png' })],
  });

  const logChannelId = process.env.TICKET_LOG_CHANNEL_ID;
  if (logChannelId) {
    const logChannel = interaction.guild.channels.cache.get(logChannelId);
    if (logChannel) {
      logChannel.send(`✅ ${data.label} ticket opened by ${interaction.user.tag}: ${channel}`).catch(() => {});
    }
  }

  await interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });
}

client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);
  await deployCommands().catch(console.error);

  const panelChannelId = process.env.PANEL_CHANNEL_ID;
  if (panelChannelId) {
    const channel = await client.channels.fetch(panelChannelId).catch(() => null);
    if (channel) {
      await channel.send(buildTicketPanel()).catch(console.error);
      console.log('Ticket panel sent from PANEL_CHANNEL_ID.');
    }
  }
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === 'ticketpanel') {
      return interaction.reply(buildTicketPanel());
    }

    if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_select') {
      return createTicket(interaction, interaction.values[0]);
    }

    if (interaction.isButton() && interaction.customId === 'close_ticket') {
      if (!interaction.channel.topic || !interaction.channel.topic.includes('Ticket Owner:')) {
        return interaction.reply({ content: 'This does not look like a ticket channel.', ephemeral: true });
      }

      await interaction.reply('Closing this ticket in 5 seconds...');
      const logChannelId = process.env.TICKET_LOG_CHANNEL_ID;
      if (logChannelId) {
        const logChannel = interaction.guild.channels.cache.get(logChannelId);
        if (logChannel) {
          logChannel.send(`🔒 Ticket closed by ${interaction.user.tag}: #${interaction.channel.name}`).catch(() => {});
        }
      }
      setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
    }
  } catch (error) {
    console.error(error);
    const message = { content: 'Something went wrong while handling that ticket.', ephemeral: true };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(message).catch(() => {});
    } else {
      await interaction.reply(message).catch(() => {});
    }
  }
});

client.login(token);