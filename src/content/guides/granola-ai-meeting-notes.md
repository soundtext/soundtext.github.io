# Granola: An AI Notepad That Captures Device Audio, Not a Bot

Meetings via Zoom, Teams, Google Meet, Slack, FaceTime, WhatsApp, and even in-person gatherings often present the same challenge: taking notes while staying engaged in the conversation. Granola takes a different approach from bot-based meeting recorders. This app runs on Mac or Windows, captures audio directly from the operating system, and then combines your rough notes with the full transcript into a structured summary.

Because it operates at the device level, Granola doesn’t need to join calls as a bot and doesn’t require host or admin permissions. Audio is transcribed in real time and then immediately deleted; only the text transcript and your notes are saved.

![Granola AI](https://cdn.emzeth.com/techguide/granola-ai.jpg)

## Summary

- Granola is the “System One” of meetings: it captures audio from the OS, rather than joining the call as a bot.
- The rough notes you take during the meeting become headings and priority markers, not content replaced by AI.
- Works with Zoom, Teams, Google Meet, Slack, FaceTime, WhatsApp, and in-person meetings without requiring host or admin permission.
- Audio is transcribed in real time and immediately deleted; only the transcript text and notes remain.
- Available in a free version, Business at $14/user/month, and Enterprise at $35/user/month.

## How It Differs from Alternatives

| Aspect | Granola (device audio) | Bot-based recorders (Otter, Fireflies) | Native platform recorders (Zoom/Teams/Meet AI) |
|---|---|---|---|
| Appears in participant list | No | Yes, as a named bot | Usually yes, varies |
| Audio retention | Deleted after transcription | Stored in vendor’s cloud | Stored in platform’s cloud |
| Can be used by non-hosts | Always | Yes | Requires host or admin permission |
| Platform coverage | Any call you can hear + video | Any video platform | Only one platform |
| Setup time | Under 5 minutes | 5–10 minutes, calendar authentication | Varies; depends on admin policy |
| Who creates the summary | You — your notes guide the AI | Automatic summary | Automatic summary |
| Outputs | Notes + transcript + chat history | Audio playback + analytics | Video file + transcript |

## Use Cases

- **Back-to-back meetings without losing documentation:** You stay focused on the conversation; Granola handles the transcription and provides structured notes afterward.
- **Executive recruiting and M&A:** Daversa Partners uses it across the team for CEO searches; evaluation criteria remain consistent across candidates, rather than depending on what you managed to type while listening.
- **Large-scale customer research:** Capture customers’ exact phrasing, then query across all interviews—for example, “What did the last five users say about pricing?”
- **Institutional memory:** Ask “What did we agree on last quarter?” across months of calls, without digging through old documents.
- **Office task automation:** Zapier → Slack publishes sales notes to a channel; HubSpot automatically updates deal statuses; Gmail creates draft follow-up emails with recipients already filled in.

## Getting Started

![How Granola AI Works](https://cdn.emzeth.com/techguide/how-granola-ai-works.jpg)

1. Download the app for Mac or Windows from granola.ai.
2. Install and sign in with Google or Microsoft SSO.
3. Connect your calendar—upcoming meetings appear automatically, with a one-minute reminder before calls with two or more participants.
4. Grant audio permissions:
   - **macOS** → System Settings > Privacy & Security → enable **Microphone** and **Screen & System Audio Recording** (the latter is required because macOS combines system audio there, even if no video is being recorded).
   - **Windows** → Settings > Privacy & Security > Microphone → enable it for Granola. System audio is handled automatically.
5. Match your audio devices — Granola uses the system defaults, so your default output must match the one used by the meeting app. On Windows, set your preferred mic/speakers as the default communication device in the Playback and Recording tabs.
6. Open Notes before the call and click **“Take notes”** when the pop-up appears.
7. Jot down rough notes during the meeting — your notes serve as headings and priority markers, not content to be replaced.
8. Click **“Enhance notes”** when the call ends. Your text remains black; AI-generated additions appear in gray.
9. Review, then share — via a link, shared folder, CRM update, or chat-with-transcript.

## Limitations & Things to Keep in Mind

- Audio device incompatibility is the number one cause of failure. If the meeting app routes audio to another device, Granola will only capture one side of the conversation. Bluetooth/USB devices can also cause audio to cut out mid-call—test with the built-in audio first.
- Audio is not a deliverable. You won’t receive a recording to play back; that’s the function of native or bot-based recording.
- Tone and body language don’t come through in transcripts. A customer who says “that’s interesting” while looking away might be interpreted as enthusiastic. Your note mentioning “seemed skeptical” is what saves the follow-up.
- Generic summaries can misjudge the context. Without your rough notes as context, a CFO’s offhand remark might be given the same weight as a decision that changes the roadmap.
- Granola sends automatic reminders, but you still have to ask for permission. There are no bot announcements during calls, so the responsibility falls on you—notifications in meetings and video watermarks are just aids, not substitutes for informing participants.
- Transcription providers still listen to the live audio. Audio is sent to the transcription provider during the call and deleted afterward—“never stored” does not mean “never transmitted.”
- There’s no native integration with video platforms, so there’s no calendar meeting metadata from within Zoom; Granola syncs meetings via your own calendar connection.

## Sources

- https://www.granola.ai/blog/how-to-use-granola-with-zoom
- https://www.granola.ai/blog/granola-microsoft-teams-bot-free-notes
- https://www.granola.ai/blog/how-to-use-ai-to-take-meeting-notes-a-step-by-step-guide-for-2026
- https://www.granola.ai/blog/how-to-record-a-meeting-and-have-ai-summarize-it-zoom-teams-google-meet-and-in-person
- https://www.youtube.com/watch?v=ZajJjPYDwWM
