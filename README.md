# TTKRZ V2 Ticket Bot

This is a ready-to-upload Discord ticket bot for GitHub + Railway.

## What it does

- Sends a Discord embed ticket panel like your screenshot.
- Uses `logo.png` as the top-right thumbnail.
- Uses `tickets.png` as the large image.
- Dropdown options:
  - 1 Week Key
  - 1 Month Key
  - 3 Month Key
  - Lifetime Key
- Each option creates a private ticket channel in its own category.
- Category IDs are controlled from Railway variables.
- Tickets have a Close Ticket button.

## Discord Developer Portal setup

1. Create an application.
2. Add a bot.
3. Copy the bot token.
4. Enable these bot permissions when inviting:
   - Manage Channels
   - View Channels
   - Send Messages
   - Read Message History
   - Attach Files
   - Use Slash Commands
5. Invite the bot to your server.

## Railway variables

Add these variables in Railway:

```env
DISCORD_TOKEN=your_bot_token
CLIENT_ID=your_application_client_id
GUILD_ID=your_server_id

ONE_WEEK_CATEGORY_ID=category_id_for_1_week
ONE_MONTH_CATEGORY_ID=category_id_for_1_month
THREE_MONTH_CATEGORY_ID=category_id_for_3_month
LIFETIME_CATEGORY_ID=category_id_for_lifetime

STAFF_ROLE_ID=your_staff_role_id
PANEL_CHANNEL_ID=channel_id_where_panel_should_send
TICKET_LOG_CHANNEL_ID=optional_log_channel_id
BOT_NAME=TTKRZ V2 Tickets
```

## GitHub + Railway

1. Upload every file from this zip into one GitHub repo.
2. Connect the repo to Railway.
3. Add the variables above.
4. Deploy.
5. The bot auto-registers `/ticketpanel`.
6. Run `/ticketpanel` in Discord to send the panel.

## Important

Keep all files in the root of the repo. Do not put them inside another folder.
