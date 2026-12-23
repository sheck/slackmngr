# Changelog

## [2.0.0] - December 23rd, 2026

Rebuilt from scratch. Your Slack token and recipes carry over.

### Added
- Hold a recipe to pick a different time, such as 2 hours or until 8 AM
- The background shows your status: navy when DND is on, yellow (amber in dark
  mode) when a status is set with notifications on
- Undo after setting or clearing a status, and Retry when Slack doesn't respond
- +15 min
- Drag recipes to reorder them
- On a wide screen, such as an unfolded phone, the status is on the left and
  recipes are on the right
- Emoji picker with search

### Changed
- New home screen icon. Installed iPhones may keep the old one. Deleting the app
  to get it also deletes your token and recipes, so export and copy them first.
- Importing, deleting and reordering recipes save right away, with Undo for the
  first two
- A recipe without DND now ends DND if it was on. Before, notifications stayed
  paused without the app showing it.
- A token is checked with Slack before it's saved
- Now built with Svelte and Vite

## [1.4.1] - November 8th, 2022
- Security update

## [1.4.0] - November 1st, 2022
- DND countdown now live updates (you'll still need to press refresh to clear it
  the status from view)

## [1.3.0] - October 25th, 2022
- Added ability to export and import recipes

## [1.2.0] - October 24th, 2022
- Updated dependencies for security purposes
- Added update available prompt (will be visible for future updates)

## [1.1.1] - February 15th, 2022

### Changed
- Updated dependencies for security purposes

## [1.1.0] - January 22nd, 2022

### Added
- Link to view changelog on settings screen

### Changed
- Fixed settings button disappearing when too many buttons are present
- Changed layout to 2 buttons per row on some screen sizes
- Improved the minutes field when editing recipes

## [1.0.1] - December 23rd, 2021

### Changed
- Improved login screen instructions
- Tweaked header design on main screen

## [1.0.0] - December 23rd, 2021

First public release!

[2.0.0]: https://github.com/sheck/slackmngr/compare/v1.4.1...v2.0.0
[1.4.1]: https://github.com/sheck/slackmngr/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/sheck/slackmngr/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/sheck/slackmngr/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/sheck/slackmngr/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/sheck/slackmngr/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/sheck/slackmngr/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/sheck/slackmngr/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/sheck/slackmngr/releases/tag/v1.0.0
