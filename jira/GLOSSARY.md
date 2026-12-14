# Glossary — Jira skill

Ubiquitous language for the Jira skill. Terms only; no implementation details.

## Site
A single Jira Cloud instance, identified by its base URL. One Site has one tenant of Projects, Users, and field definitions.

## Profile
A named set of credentials and defaults for one Site. A Profile belongs to exactly one Site; a Site may have several Profiles (for example a human account and a bot account). A Profile may be **read-only**, meaning no command run under it may change anything on the Site.

## Active Profile
The Profile a command runs under, chosen by the Profile resolution order. Every command runs under exactly one Active Profile.

## Issue
A Jira work item identified by its key (for example `PROJ-123`). Carries a Status, fields, Comments, Links, and Attachments.

## Transition
A named move of an Issue from one Status to another, as allowed by the Issue's workflow. A Transition may require a Resolution.

## Comment
A piece of rich text attached to an Issue by an author at a time. Comments can be listed, added, edited, and deleted.

## Link
A typed, directed relationship between two Issues. The type names both directions (for example "blocks" / "is blocked by").

## Blocking Link
A Link whose type is "Blocks". **Removing a blocker** means deleting a Blocking Link between two Issues. It does not touch the Flagged field; that is a different concept and is out of scope.

## Attachment
A file stored on an Issue, with a name, size, and media type.

## Rich Text
Human-authored formatted text on descriptions and Comments. The skill speaks Markdown; the Site stores Atlassian Document Format (ADF). The conversion covers a bounded subset of formatting.

## Field Name
The human-readable name of an Issue field (for example "Story Points"). Field Names map to Site-specific field identifiers; the user and Claude always refer to fields by Field Name.

## Destructive Command
A command that removes or irreversibly changes data on the Site: deleting a Comment, removing a Link, deleting an Attachment. Destructive Commands require explicit confirmation.

## Write Command
Any command that changes data on the Site, destructive or not. Write Commands are refused under a read-only Profile and support a dry run.
