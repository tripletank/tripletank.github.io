# Nico on Telegram

The same Nico as [Second Cup](https://tripletank.github.io/second-cup/), as a private Telegram bot. Unlike the page, she can send you reminders when it isn't open.

She only works while this program is running, so use a computer that stays on.

## Set it up

1. In Telegram, open a chat with **@BotFather** and send `/newbot`. Choose a name, then a username that ends in `bot`.
2. BotFather sends you a long **token**. It works like a password. Don't post it or save it in this repository.
3. On this repository's GitHub page, choose **Code**, then **Download ZIP**, and unzip it.
4. Start her:
   - **Windows:** double-click `start-nico.bat`. If Node.js is missing, it opens the download page.
   - **Mac or Linux:** install [Node.js](https://nodejs.org) (version 18 or newer), open a terminal in the unzipped folder, and run `node bot/telegram.js`.
5. Paste the token when it asks. It's kept in `bot/token.txt` on your computer, so you only do this once.
6. Open the link it shows and press **Start** right away. The first person to write to the bot becomes its owner, and it turns everyone else away.

## Things to say

- Tap the **menu button** next to the message box to see everything she can do.
- `remind me at 8 pm to take my inhaler` (every day), then `just once` if you only want it one time
- `remind me in 20 minutes to check the oven`, `remind me tomorrow at 9 am to call the doctor`, `remind me every Monday at 9 am to take out the trash`
- `my reminders`, `delete reminder 1`
- When a reminder arrives, tap **I did it** or **Remind me in 10 minutes**.
- `save my plan: ...` keeps your asthma action plan, and she shows it if you say you can't breathe. `my plan`, `delete my plan`
- `how have I been` sums up your check-ins from the last 7 days
- `tell me a story`, `what time is it`
- `remember that I hate phone calls`, `what do you remember`, `forget everything`
- `check in with me`, `it's too much`, `help me word something`, `I can't get started`

## Good to know

- **Privacy:** Telegram bot chats are not end-to-end encrypted. What you type passes through Telegram. The page on the site keeps everything on your device instead.
- **Memory** is kept in `bot/data.json` on your computer. Delete that file to erase it and choose a new owner.
- **Reminders** use the computer's clock. If the bot is off for more than 30 minutes past a reminder, she tells you what you missed when she wakes up again the same day (or any later day, for one-time reminders). Don't rely on it alone for medicine; set a phone alarm too.
- **Not in the US?** Set the environment variable `NICO_EMERGENCY` to your number, such as `112`, before starting.
- `TELEGRAM_BOT_TOKEN` can also hold the token, if you'd rather not keep it in a file.
- To let anyone use the bot, set `NICO_OPEN` to `1`.
