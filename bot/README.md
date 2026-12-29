# Nico on Telegram

The same Nico as [Second Cup](https://tripletank.github.io/second-cup/), as a private Telegram bot. Unlike the page, she can send you reminders when it isn't open.

She only works while this program is running, so use a computer that stays on.

## Set it up

1. In Telegram, open a chat with **@BotFather** and send `/newbot`. Choose a name, then a username that ends in `bot`.
2. BotFather sends you a long **token**. It works like a password. Don't post it or save it in this repository.
3. Install [Node.js](https://nodejs.org) (version 18 or newer).
4. On this repository's GitHub page, choose **Code**, then **Download ZIP**, and unzip it.
5. Open a terminal in the unzipped folder and run this with your own token.

   Mac or Linux:

   ```
   TELEGRAM_BOT_TOKEN=your-token node bot/telegram.js
   ```

   Windows (PowerShell):

   ```
   $env:TELEGRAM_BOT_TOKEN="your-token"; node bot/telegram.js
   ```

6. Open your bot in Telegram and press **Start**. Do this right away: the first person to write to it becomes its owner, and it turns everyone else away.

## Things to say

- `remind me at 8 pm to take my inhaler`, `my reminders`, `delete reminder 1`
- `remember that I hate phone calls`, `what do you remember`, `forget everything`
- `check in with me`, `it's too much`, `help me word something`, `I can't get started`

## Good to know

- **Privacy:** Telegram bot chats are not end-to-end encrypted. What you type passes through Telegram. The page on the site keeps everything on your device instead.
- **Memory** is kept in `bot/data.json` on your computer. Delete that file to erase it and choose a new owner.
- **Reminders** use the computer's clock. If the bot is off for more than 30 minutes past a reminder, that day's reminder is skipped. Don't rely on it alone for medicine; set a phone alarm too.
- **Not in the US?** Add `NICO_EMERGENCY=112` (or your number) the same way you add the token.
- To let anyone use the bot, add `NICO_OPEN=1`.
