# Changelog

## Unreleased

### Added

- Preview Miro item count in three sizes, with medium selected by default. The preview uses offline sample data without reading a board.

### Changed

- The development build uses the new connector directory. Upgrade the client and workspace host to Aides 0.8.6 or later before installing. Board permissions are unchanged.

## 1.0.0

### Added

- Browse Miro boards and frames, inspect visible connections and count frame items in a read-only widget.
- Create notes and shapes, replace text and arrange selected objects in two columns. Review positions and overlaps before approving a move.
- Follow the English or Simplified Chinese interface and Skill guidance for recovering from partial changes.

### Security

- Use a reviewed read-only connection for display. Editing needs a separately authorized registration and individual approvals. Board data stays out of model inputs.
- Review per-item results after a conflict or interruption. Refresh before retrying changes. Removing access leaves completed edits in Miro.
