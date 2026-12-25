# Basket

Enable the components you need in the plugin manager. Turning off the main Basket entry disables all six components.

## In chat

- **Delete session…** in the sidebar removes the session directory, workspace entry and cached projections after confirmation. This cannot be undone. Attachments shared with other sessions are not removed.
- **Delete a turn** using the trash icon beside a reply. This removes the turn from the model’s context, not from the log on disk. Later turns remain available.

## In Settings

- **Hot restart** lets you restart DSH or shut down the instance. Both can interrupt running work. When the agent requests a restart, DSH asks for approval by default and the agent can resume afterward. A manual restart does not schedule a continuation.
- **Completion chime** lets you choose a sound, volume and which sessions trigger alerts. System notifications are optional and require browser permission.
- **Per-turn cost** estimates the cost shown below each reply from token usage and model prices. You can supply custom prices. Estimates are not billing records.
- **Auto-authorization** only applies to sessions using the custom `auto-approve` permission preset. DSH stores the preset name as a fixed string, so the plugin client localizes the default label in the permission controls: Chinese UI shows the Chinese label, and other languages fall back to “Auto-authorization”. Custom preset names are shown as configured. Restart DSH if the preset was just added.

Auto-authorization can allow operations outside the sandbox without asking you first. It uses rules and may send the request reason to a judge model, incurring additional model usage. High-risk classifications and failed evaluations go to human review. Decisions, learned rules and audit records are stored locally under `$DSH_HOME/basket/approval/`. Turn off Auto-authorization to return requests to the normal approval process.
