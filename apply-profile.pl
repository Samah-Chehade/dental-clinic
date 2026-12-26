#!/usr/bin/perl
# Adds "My Profile" to the backend. Run from the dental-clinic folder:  perl apply-profile.pl
use strict; use warnings;
my $ok = 1;
sub edit {
  my ($file, $from, $to, $what) = @_;
  open(my $in, '<:raw', $file) or do { print "FAIL  $file: not found\n"; $ok = 0; return };
  local $/; my $s = <$in>; close $in;
  if (index($s, $to) >= 0) { print "OK    $what (already there)\n"; return }
  my $i = index($s, $from);
  if ($i < 0) { print "FAIL  $what: line not found in $file\n"; $ok = 0; return }
  substr($s, $i, length($from)) = $to;
  open(my $out, '>:raw', $file) or die; print $out $s; close $out;
  print "OK    $what\n";
}

# 1. server.js: connect the new route, and allow photos (sent as text) up to 5 MB
edit('backend/src/server.js',
  "import appointmentRoutes from './routes/appointments.js'\n",
  "import appointmentRoutes from './routes/appointments.js'\nimport profileRoutes from './routes/profile.js'\n",
  'server.js: import profileRoutes');
edit('backend/src/server.js',
  "app.use('/api/appointments', appointmentRoutes)\n",
  "app.use('/api/appointments', appointmentRoutes)\napp.use('/api/profile', profileRoutes)\n",
  "server.js: app.use('/api/profile')");
edit('backend/src/server.js',
  "app.use(express.json())",
  "app.use(express.json({ limit: '5mb' })) // photos come as text, so allow up to 5 MB",
  'server.js: express.json limit 5mb');

# 2. schema.sql: a photo is long text, VARCHAR(255) is too short
edit('database/schema.sql',
  "  photo          VARCHAR(255) NULL,\n",
  "  photo          MEDIUMTEXT   NULL,  -- the photo as text (data:image/...;base64,...)\n",
  'schema.sql: photo MEDIUMTEXT');

# 3. store.jsx: updateUser also saves in MySQL
edit('frontend/src/store.jsx',
  "    updateUser(patch) { setUsers((us) => us.map((u) => (u.id === userId ? { ...u, ...patch } : u))) },\n",
  "    // My Profile: show the change right away, then save it in MySQL. Returns {} or { error }\n" .
  "    async updateUser(patch) {\n" .
  "      const before = user\n" .
  "      setUsers((us) => us.map((u) => (u.id === userId ? { ...u, ...patch } : u)))\n" .
  "      if (!useServer) return {}\n" .
  "      try {\n" .
  "        const u = await callServer('/profile', { method: 'PUT', body: patch })\n" .
  "        setUsers((us) => us.map((x) => (x.id === userId ? { ...x, ...u } : x)))\n" .
  "        return {}\n" .
  "      } catch (e) {\n" .
  "        setUsers((us) => us.map((x) => (x.id === userId ? before : x))) // not saved: put back the old values\n" .
  "        return { error: e.message }\n" .
  "      }\n" .
  "    },\n",
  'store.jsx: updateUser saves in MySQL');

# 4. Staff.jsx: the Save button waits for the server and shows its error (e.g. 409)
edit('frontend/src/pages/Staff.jsx',
  "onSubmit={(e) => { e.preventDefault(); updateUser(f); setSaved(true); setTimeout(() => setSaved(false), 2000) }}",
  "onSubmit={async (e) => { e.preventDefault(); const r = await updateUser(f); if (r.error) return setMsg(['danger', r.error]); setMsg(null); setSaved(true); setTimeout(() => setSaved(false), 2000) }}",
  'Staff.jsx: Save waits for the server');

print $ok ? "\nDONE: all 6 changes are in.\n" : "\nSomething was not found. Nothing is broken; send Claude the FAIL lines.\n";
