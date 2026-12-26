#!/usr/bin/perl
# Home page design: Our Services (4 groups) + slim footer + moving icons.
# Run from the dental-clinic folder:  perl apply-home.pl
use strict; use warnings; use utf8;
binmode STDOUT, ':utf8';
my $ok = 1;
my $f = 'frontend/src/pages/Public.jsx';
open(my $in, '<:utf8', $f) or die "FAIL  $f not found\n"; local $/; my $s = <$in>; close $in;
open(my $bk, '>:utf8', "$f.bak") or die; print $bk $s; close $bk;   # backup first

sub rep {
  my ($from, $to, $what, $start, $mark) = @_;
  if (index($s, defined $mark ? $mark : $to) >= 0) { print "OK    $what (already there)\n"; return }
  my $i = index($s, $from, $start || 0);
  if ($i < 0) { print "FAIL  $what\n"; $ok = 0; return }
  substr($s, $i, length($from)) = $to; print "OK    $what\n";
}

rep("import { Mail, Lock, User, Phone, Clock, MapPin, MailCheck, Navigation } from 'lucide-react'",
    "import { Mail, Lock, User, Phone, Clock, MapPin, MailCheck, Navigation, Stethoscope, Sparkles, ShieldCheck, Smile, ArrowRight } from 'lucide-react'",
    'icons import', 0, 'Stethoscope, Sparkles, ShieldCheck');

rep("\nexport function Home() {",
    "\n// The services shown on the home page: 4 groups that cover everything the doctor does\n" .
    "const SERVICES = [\n" .
    "  [Stethoscope, 'General Care', 'Check-ups, cleaning and x-rays to keep your smile healthy.'],\n" .
    "  [ShieldCheck, 'Restorative', 'Fillings, root canals, crowns and implants.'],\n" .
    "  [Sparkles, 'Cosmetic', 'Whitening, veneers and smile design.'],\n" .
    "  [Smile, 'Orthodontics', 'Braces for teens and adults, step by step.'],\n" .
    "]\n\nexport function Home() {",
    'SERVICES list', 0, 'const SERVICES = [');

rep("      <section className=\"container py-5\" id=\"visit\">",
    "      <section className=\"container py-5 sv-section\" id=\"services\">\n" .
    "        <div className=\"text-center mb-4 reveal\">\n" .
    "          <h2 className=\"fw-bold fs-3 mb-1\">Our Services</h2>\n" .
    "          <p className=\"text-muted mb-0\">Gentle care for the whole family, all in one place</p>\n" .
    "        </div>\n" .
    "        <div className=\"sv-grid\">\n" .
    "          {SERVICES.map(([Icon, title, text], i) => (\n" .
    "            <div key={title} className=\"sv-card reveal\" style={{ transitionDelay: `\${i * 0.07}s` }}>\n" .
    "              <span className=\"sv-icon\"><Icon size={22} /></span>\n" .
    "              <div className=\"sv-title\">{title}</div>\n" .
    "              <div className=\"sv-text\">{text}</div>\n" .
    "            </div>\n" .
    "          ))}\n" .
    "        </div>\n" .
    "        <p className=\"text-center text-muted mt-3 mb-0 sv-more reveal\">\x{2026}and much more. Ask us about any treatment.</p>\n" .
    "      </section>\n\n" .
    "      <section className=\"container py-5\" id=\"visit\">",
    'Our Services section', 0, 'id="services"');

my $h = index($s, 'export function Home');
rep("      </section>\n    </div>\n  )\n}",
    "      </section>\n\n" .
    "      <footer className=\"site-footer\">\n" .
    "        <div className=\"container ft-row\">\n" .
    "          <div className=\"ft-brand\"><ToothIcon size={20} /> Dental Clinic</div>\n" .
    "          <div className=\"ft-copy\">\x{a9} {new Date().getFullYear()} \x{b7} Beirut, Lebanon</div>\n" .
    "          <button className=\"btn ft-book\" onClick={() => nav(user?.role === 'patient' ? '/book' : '/login')}>Book Now <ArrowRight size={16} /></button>\n" .
    "        </div>\n" .
    "      </footer>\n    </div>\n  )\n}",
    'footer', $h, 'className="site-footer"');

# ---- v2: remove the subtitle and the ©, "and much more" as a pill ----
{ my $sub = "          <p className=\"text-muted mb-0\">Gentle care for the whole family, all in one place</p>\n";
  my $i = index($s, $sub); if ($i >= 0) { substr($s, $i, length($sub)) = ''; print "OK    v2: remove the services subtitle\n" } else { print "OK    v2: remove the services subtitle (already there)\n" } }
{ my $old = "<p className=\"text-center text-muted mt-3 mb-0 sv-more reveal\">\x{2026}and much more. Ask us about any treatment.</p>";
  my $i = index($s, $old); if ($i >= 0) { substr($s, $i, length($old)) = "<div className=\"sv-more reveal\"><Sparkles size={16} /> \x{2026}and much more. Ask us about any treatment.</div>"; print "OK    v2: and much more as a pill\n" } else { print "OK    v2: and much more as a pill (already there)\n" } }
{ my $old = "<div className=\"ft-copy\">\x{a9} {new Date().getFullYear()} \x{b7} Beirut, Lebanon</div>";
  my $i = index($s, $old); if ($i >= 0) { substr($s, $i, length($old)) = "<div className=\"ft-copy\">Beirut, Lebanon</div>"; print "OK    v2: remove the year from the footer\n" } else { print "OK    v2: remove the year from the footer (already there)\n" } }

# ---- v3: remove "from N reviews" ----
{ my $rc = " from {shownReviews.length} review{shownReviews.length === 1 ? '' : 's'}";
  my $i = index($s, $rc); if ($i >= 0) { substr($s, $i, length($rc)) = ''; print "OK    v3: remove \"from N reviews\"\n" } else { print "OK    v3: remove \"from N reviews\" (already there)\n" } }

# ---- v4: the pill opens the chat, footer without the city ----
rep("Smile, ArrowRight } from 'lucide-react'", "Smile, ArrowRight, MessageCircle } from 'lucide-react'", 'v4: chat icon import', 0, 'MessageCircle } from');
rep("<div className=\"sv-more reveal\"><Sparkles size={16} /> \x{2026}and much more. Ask us about any treatment.</div>",
    "{(!user || user.role === 'patient') && (\n          <button type=\"button\" className=\"sv-more reveal\" onClick={() => window.dispatchEvent(new Event('open-chat'))}><MessageCircle size={17} /> Have a question? Chat with us</button>\n        )}",
    'v4: Have a question? Chat with us', 0, "new Event('open-chat')");
{ my $fc = "          <div className=\"ft-copy\">Beirut, Lebanon</div>\n";
  my $i = index($s, $fc); if ($i >= 0) { substr($s, $i, length($fc)) = ''; print "OK    v4: remove Beirut, Lebanon from the footer\n" } else { print "OK    v4: remove Beirut, Lebanon (already there)\n" } }

# ---- v6: no Book Now button in the footer ----
{ my $bn = "          <button className=\"btn ft-book\" onClick={() => nav(user?.role === 'patient' ? '/book' : '/login')}>Book Now <ArrowRight size={16} /></button>\n";
  my $i = index($s, $bn); if ($i >= 0) { substr($s, $i, length($bn)) = ''; print "OK    v6: remove Book Now from the footer\n" } else { print "OK    v6: remove Book Now from the footer (already there)\n" } }

# ---- v8: the footer says "Brighter smiles start here" ----
{ my $o = "<div className=\"ft-brand\"><ToothIcon size={20} /> Dental Clinic</div>";
  my $i = index($s, $o); if ($i >= 0) { substr($s, $i, length($o)) = "<div className=\"ft-brand\"><ToothIcon size={20} /> Brighter smiles start here</div>"; print "OK    v8: footer sentence\n" } else { print "OK    v8: footer sentence (already there)\n" } }

# other files: the chat also for visitors, and the right clinic phone
sub edit_file {
  my ($file, $pairs, $what) = @_;
  open(my $fi, '<:utf8', $file) or do { print "FAIL  $file not found\n"; $ok = 0; return };
  my $t = <$fi>; close $fi; my $changed = 0;
  for my $p (@$pairs) {
    my ($from, $to, $mark) = @$p;
    next if index($t, $mark) >= 0;
    my $i = index($t, $from);
    if ($i < 0) { print "FAIL  $what\n"; $ok = 0; return }
    substr($t, $i, length($from)) = $to; $changed = 1;
  }
  if ($changed) { open(my $fo, '>:utf8', $file) or die; print $fo $t; close $fo }
  print "OK    $what\n";
}
edit_file('frontend/src/components/ChatWidget.jsx', [
  ["  const first = user.name.split(' ')[0]\n", "  const first = user ? user.name.split(' ')[0] : 'there' // visitors who are not logged in see \"Hi there\"\n", "const first = user ?"],
  ["  useEffect(() => { body.current && (body.current.scrollTop = body.current.scrollHeight) }, [msgs, open])\n",
   "  useEffect(() => { body.current && (body.current.scrollTop = body.current.scrollHeight) }, [msgs, open])\n  // the home page button \"Have a question? Chat with us\" opens the chat\n  useEffect(() => {\n    const openChat = () => { setOpen(true); setHint(false) }\n    window.addEventListener('open-chat', openChat)\n    return () => window.removeEventListener('open-chat', openChat)\n  }, [])\n",
   "addEventListener('open-chat'"],
  ["01 234 567", "71209979", "71209979"],
], 'ChatWidget: visitors can chat, clinic phone 71209979');
edit_file('frontend/src/components/Layouts.jsx', [
  ["      {user?.role === 'patient' && <ChatWidget />}", "      {(!user || user.role === 'patient') && <ChatWidget />}", "(!user || user.role === 'patient') && <ChatWidget />"],
], 'Layouts: chat for visitors and patients');

if ($ok) { open(my $o, '>:utf8', $f) or die; print $o $s; close $o }

# CSS
my $c = 'frontend/src/styles.css';
open(my $ci, '<:utf8', $c) or die; my $css = <$ci>; close $ci;
if (index($css, 'Home page: Our Services (4 groups)') >= 0) { print "OK    styles (already there)\n" }
else { open(my $add, '<:utf8', 'home-design.css') or die; my $x = <$add>; close $add;
       open(my $co, '>>:utf8', $c) or die; print $co "\n$x"; close $co; print "OK    styles added\n" }

open($ci, '<:utf8', $c) or die; $css = <$ci>; close $ci;
if (index($css, 'Home v2:') >= 0) { print "OK    v2 styles (already there)\n" }
else { open(my $add2, '<:utf8', 'home-v2.css') or die; my $y = <$add2>; close $add2;
       open(my $co2, '>>:utf8', $c) or die; print $co2 "\n$y"; close $co2; print "OK    v2 styles added\n" }

open($ci, '<:utf8', $c) or die; $css = <$ci>; close $ci;
if (index($css, 'Home v3:') >= 0) { print "OK    v3 styles (already there)\n" }
else { open(my $add3, '<:utf8', 'home-v3.css') or die; my $z = <$add3>; close $add3;
       open(my $co3, '>>:utf8', $c) or die; print $co3 "\n$z"; close $co3; print "OK    v3 styles added\n" }

open($ci, '<:utf8', $c) or die; $css = <$ci>; close $ci;
if (index($css, 'Home v4:') >= 0) { print "OK    v4 styles (already there)\n" }
else { open(my $add4, '<:utf8', 'home-v4.css') or die; my $w = <$add4>; close $add4;
       open(my $co4, '>>:utf8', $c) or die; print $co4 "\n$w"; close $co4; print "OK    v4 styles added\n" }

# v6: remove the dark top bar (if it was added before), then add the white bars with blue touches
open($ci, '<:utf8', $c) or die; $css = <$ci>; close $ci;
{ my $a = index($css, "/* Home v5: the top bar uses the same dark design as the footer */");
  if ($a >= 0) {
    my $endmark = "\@media (prefers-reduced-motion: reduce) { .site-nav .brand svg, .site-footer .ft-brand svg { animation: none; } }";
    my $b = index($css, $endmark, $a);
    if ($b >= 0) { substr($css, $a, $b + length($endmark) - $a) = ''; open(my $cw, '>:utf8', $c) or die; print $cw $css; close $cw; print "OK    removed the dark top bar\n" }
    else { print "FAIL  could not remove the dark top bar\n"; $ok = 0 }
  } }
if (index($css, 'Home v6:') >= 0) { print "OK    v6 styles (already there)\n" }
else { open(my $add6, '<:utf8', 'home-v6.css') or die; my $v = <$add6>; close $add6;
       open(my $co6, '>>:utf8', $c) or die; print $co6 "\n$v"; close $co6; print "OK    v6 styles: white bars with blue touches + beating tooth\n" }

open($ci, '<:utf8', $c) or die; $css = <$ci>; close $ci;
if (index($css, 'Home v7:') >= 0) { print "OK    v7 styles (already there)\n" }
else { open(my $add7, '<:utf8', 'home-v7.css') or die; my $q = <$add7>; close $add7;
       open(my $co7, '>>:utf8', $c) or die; print $co7 "\n$q"; close $co7; print "OK    v7 styles: footer name on the left, buttons a bit to the right\n" }

print $ok ? "\nDONE: the home page is ready. Press Cmd+Shift+R.\n" : "\nNothing in Public.jsx was changed. Send Claude the FAIL lines.\n";
