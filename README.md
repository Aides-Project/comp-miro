# Miro for Aides

[简体中文](README.zh-Hans.md)

## Overview

Open a Miro board, inspect its frames and arrange sticky notes or shapes. Preview every change in the native canvas. Live access needs a reviewed Miro connection, which this package cannot activate.

## Features

- Pan, zoom and select on a board. Inspect frames, sticky notes, shapes and connections between visible objects. A partial board is read-only.
- Add a square sticky note, rectangle, circle, triangle or diamond. Replace an item's text with plain text, up to 1,000 UTF-8 bytes. Replacing text removes its formatting.
- Reposition one to eight editable items or arrange them in two columns within each original frame. Review old and proposed positions and check for overlaps. A move preserves text, sizes and parent frames.
- Count direct children of a selected frame or top-level canvas in a read-only widget. The count excludes connectors and may include item types the canvas does not draw. Check the timestamp and status before relying on the total.

## Getting started

1. In the intended Area, enable Miro. Connect the correct team and user through the workspace host. Choose display access and the operations you need. Start with board reading and enable counting if you want the widget.
2. Add one authorized board per line using `miro.TEAM_ID.BOARD_ID`. Get the numeric team ID from your team administrator. Copy the [board ID](https://developers.miro.com/docs/miro-live-embed-with-a-direct-link) after `/app/board/`, keeping a trailing equals sign. For example, team `120` and board `uXjVOabc123=` give `miro.120.uXjVOabc123=`. Leave out slashes, URL parameters and tokens.
3. In **Team and board**, choose a board and select **Open board**. Pick a frame, the top level or all frames. Use **Pan** to move the viewport and **Select** to draw a box around items. You can also check individual items under **Objects and connectors**.
4. If editing is available, request the separate editing grant and enable only the required actions. Choose **Add object** for a new note or shape. Select a single editable item to **Edit text**. Preview a change and choose **Review changes**. Verify the account, board, affected objects and destination. Collaborators may see changes or receive notifications. Approve only the intended change. Check the receipt and refresh before making another change.

In **Edit widgets**, preview the small, medium and large sizes. Medium is the default. The preview uses a sample count of 18 and a fictional check time without contacting Miro.

To add **Miro item count**, choose the same connection as the canvas. Enter the authorized board reference and the digits after # in the **Frame** menu, or use `canvas` for top-level objects. Keep private names out of widget labels. Zero indicates an empty selection only after a complete check. A dash means no value was returned. Open the widget heading to locate the frame, verify the proposed board and choose **Open board**.

## Examples

Ask “How do I arrange six selected notes in two columns?” The **Arrange Miro sticky notes** Skill can explain the steps without a Miro connection. It cannot see your selection, approve changes or verify results. Keep the selection in the canvas and keep board details out of chat. Select six editable notes, choose **Two columns** and compare the preview with their current positions. Check the items outside the selection and the edges of each frame. Cancel if the layout overlaps or does not fit.

Moves run in sequence. If the third move fails, the first two may already be visible to collaborators. Check each receipt and select **Refresh board**. Verify uncertain results directly in Miro. Exclude completed items, resolve locks or conflicts and approve a new preview only for the remaining changes. If only one note remains, use **Move by…** and check its destination. Repeat this check after a timeout or lost receipt, including when adding a note.

## Requirements

Use Aides 0.8.6 or later with presentation v4, the Miro canvas and service adapter, and matching `service:1`, `ecosystemServices:2`, `serviceGroups:1` and `widgetPresentation:1` on the client and workspace host. Upgrade incompatible devices first. The [board scopes](https://developers.miro.com/reference/scopes) are available on all plans. You need network access, a Miro account, team approval where required and access to each chosen board. The component makes no purchases.

If no reviewed sign-in is available, ask the workspace administrator to check registration. A missing editor registration leaves editing unavailable. Never paste a token. If disconnected, check the account and board permissions, reconnect and reselect the resources. For a rate limit, wait the indicated interval. Refresh a partial board after edits settle. Very large boards can exceed the retrieval limit. Review omitted items directly in Miro.

## Permissions

The host uses a reviewed [OAuth connection](https://developers.miro.com/docs/getting-started-with-oauth) for the selected team and user. Reading requires `boards:read`. Editing requires a separate registration with both `boards:read` and `boards:write` for verification. Each change requires approval. Miro receives requests for the board, item IDs and approved changes. The component offers no deletion, access management or automatic retries. Concurrent edits remain possible between the version check and a write.

Board data and derived counts are for native display only. The Skill has no board operations. There is no model access, forwarding to other services, background automation, indexing, vector search or component dataset for board content. The [Miro developer terms](https://miro.com/legal/developer-terms-of-use/) apply.

To stop access, disable the relevant actions or remove the board in the Area. Disconnect the account and check revocation in Miro, especially after an interrupted disconnect. Remove the connected app in Miro if necessary. Uninstalling the component leaves the board and completed edits in Miro. Recheck account, resources and disabled actions on reinstall or upgrade.

## Development

Use Node.js 24.12 or later. This development build uses `component/connectors/`. Until the [pinned tools](https://github.com/Aides-Project/components/tree/62a415fbe88026cf3556d43ffaf778fe7aac7020) are updated, run local checks with a matching CLI and SDK that support this directory and widget presentation v1. Set AIDES_COMPONENT_CLI to the absolute path of cli/index.mts in that checkout. Before installation, check that `inspect` lists service v1, ecosystemServices v2, serviceGroups v1 and widgetPresentation v1 under hostRequirements.

~~~sh
node "$AIDES_COMPONENT_CLI" inspect
node "$AIDES_COMPONENT_CLI" validate
node "$AIDES_COMPONENT_CLI" locales
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node --test test/*.test.mjs
node "$AIDES_COMPONENT_CLI" publication check
node "$AIDES_COMPONENT_CLI" publication check --version 1.0.0
node "$AIDES_COMPONENT_CLI" package component dist
node "$AIDES_COMPONENT_CLI" verify dist/miro-1.0.0.zip dist/miro-1.0.0.zip.sha256
~~~

Set AIDES_DEBUG_SERVER to the matching absolute debug AidesServer executable. Check capability negotiation and the offline installation lifecycle in a disposable workspace.

~~~sh
node "$AIDES_COMPONENT_CLI" inspect dist/miro-1.0.0.zip
node test/isolated.mjs dist/miro-1.0.0.zip
node "$(dirname "$AIDES_COMPONENT_CLI")/isolated.mts" dist/miro-1.0.0.zip
~~~

The local ZIP has no Miro account. The test verifies that a stored board reference alone cannot read a board. Use the [connection and verification guide](CONNECTION.md) before any authorized sandbox run. Inspect normal, empty, error and denied previews in English and Simplified Chinese. Production requires a separate signed catalog and service review.

## Contributing

Follow the [contribution guide](CONTRIBUTING.md). Use synthetic data. Update both languages, tests and the [changelog](CHANGELOG.md) together.

## License

[MIT](LICENSE) covers this package. Miro boards and their contents retain their own rights.
