/*
  # Create search history table

  1. New Tables
    - `search_history`
      - `id` (uuid, primary key)
      - `search_number` (integer) - Sequential number for display (Search 1, 2, 3...)
      - `from_location` (text) - Departure location
      - `to_location` (text) - Destination location
      - `depart_date` (text) - Departure date
      - `travelers` (integer) - Number of travelers
      - `cabin_class` (text) - Cabin class selection
      - `created_at` (timestamptz) - When the search was created
  
  2. Security
    - Enable RLS on `search_history` table
    - Add policy for anyone to read search history (public data)
    - Add policy for anyone to insert search history
*/

CREATE TABLE IF NOT EXISTS search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  search_number integer NOT NULL,
  from_location text NOT NULL,
  to_location text NOT NULL,
  depart_date text NOT NULL,
  travelers integer NOT NULL DEFAULT 1,
  cabin_class text NOT NULL DEFAULT 'Economy',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view search history"
  ON search_history
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create search history"
  ON search_history
  FOR INSERT
  WITH CHECK (true);