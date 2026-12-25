/* ╔══════════════════════════════════════════════════════════════════════════╗
   ║  SERVER ADDRESS - the ONE constant to change.                            ║
   ║  "auto"  = use the site this page was loaded from (works out of the box  ║
   ║            when the Cloudflare Worker / Node relay also serves the game) ║
   ║  or put your relay here, e.g.  "wss://motel.example.com"                 ║
   ╚══════════════════════════════════════════════════════════════════════════╝ */
const RELAY_URL = "auto";
const HOME_URL = "wss://motel.sam4.lol";   // used by "auto" in the Android app, the Windows version and a page opened from a file

const VERSION = "1.5.0";
const TICK = 1 / 30;            // simulation step (host-authoritative, 30 Hz)
const SNAP_HZ = 20;             // host -> guest snapshots per second
const CONNECT_TIMEOUT = 9000;   // ms before a connection attempt shows an error + retry
const PEER_GRACE = 60000;       // ms we wait for a dropped partner
