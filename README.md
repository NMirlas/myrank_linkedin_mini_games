# MyRank – LinkedIn Mini Games

A small Chrome extension that opens your LinkedIn Games results pages and shows your rank and score for:

- Crossclimb
- Pinpoint
- Queens
- Tango
- Zip
- Mini Sudoku

## What It Does

This extension:

- opens the LinkedIn Games results pages in a background tab
- clicks the full leaderboard view
- reads your rank and score from the page
- shows the results in the extension popup

## Privacy

This project does not have a backend, analytics, or any cloud storage.

It only scrapes the LinkedIn Games leaderboard pages in your browser session and displays the results locally in the popup.

It does not save your leaderboard data to a server.

## Warning

This extension automates scraping data from LinkedIn Games leaderboard pages. That kind of automation may violate LinkedIn's Terms of Service or policies.

Use it at your own risk.

In my own use, I have run it a few times a day and nothing happened, but that is only personal anecdotal experience, not a promise or guarantee of safety.

## Installation

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Turn on `Developer mode`.
4. Click `Load unpacked`.
5. Select this project folder.

No build step is required.

## Permissions

- `tabs`: used to open and navigate the LinkedIn Games results pages
- `scripting`: used to inject the parser scripts into those pages
- `https://www.linkedin.com/*`: required because the extension reads LinkedIn Games result pages

## Notes

- This project is not affiliated with LinkedIn.
- The extension is intended to be loaded directly as an unpacked extension from the repository.
# myrank_linkedin_mini_games
