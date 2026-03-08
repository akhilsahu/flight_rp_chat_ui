/*
  # Create messages table for chat history

  1. New Tables
    - `messages`
      - `id` (uuid, primary key)
      - `search_id` (uuid, foreign key to search_history)
      - `content` (text, message content)
      - `sender` (text, either 'user' or 'assistant')
      - `message_type` (text, either 'search' or 'chat')
      - `created_at` (timestamp)
  
  2. Security
    - Enable RLS on `messages` table
    - Add policy for anyone to read messages (public data)
    - Add policy for anyone to insert messages

  3. Important Notes
    - Messages are linked to searches to maintain conversation context
    - Each search can have multiple messages
    - Messages are ordered by creation time
    - message_type distinguishes between search queries and chat messages
*/

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  search_id uuid NOT NULL REFERENCES search_history(id) ON DELETE CASCADE,
  content text NOT NULL,
  sender text NOT NULL CHECK (sender IN ('user', 'assistant')),
  message_type text NOT NULL DEFAULT 'chat' CHECK (message_type IN ('search', 'chat')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view messages"
  ON messages
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create messages"
  ON messages
  FOR INSERT
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_messages_search_id ON messages(search_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);