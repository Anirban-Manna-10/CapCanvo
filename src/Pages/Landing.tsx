import { SignInButton, SignedIn, SignedOut } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Box, Stack, Typography, Button, Container, Paper } from "@mui/material";
import {
  SyncOutlined,
  PeopleAltOutlined,
  CloudDoneOutlined,
  BoltOutlined,
  AddCircleOutlined,
  PersonAddOutlined,
  Create,
} from "@mui/icons-material";

// ---- Same token system as Dashboard/Board — worth extracting into a shared
// src/theme/tokens.ts now that three screens duplicate this block. ----
const tokens = {
  canvas: "#F5F6F8",
  surface: "#FFFFFF",
  ink: "#15171C",
  slate: "#5B616E",
  hairline: "#E4E6EB",
  brand: "#4B4FE0",
  brandHover: "#3D40C9",
  brandSoft: "#EEEEFC",
};
const FONT_UI = "'IBM Plex Sans','Inter',system-ui,sans-serif";
const FONT_MONO = "'IBM Plex Mono','SFMono-Regular',monospace";
const PRESENCE_COLORS = ["#F2664B", "#E0982E", "#1CA890", "#D6488F", "#4B4FE0"];

const FEATURES = [
  {
    icon: <SyncOutlined fontSize="small" />,
    title: "Draw together, live",
    description: "Every stroke, shape, and note syncs instantly across everyone on the board.",
  },
  {
    icon: <PeopleAltOutlined fontSize="small" />,
    title: "See who's here",
    description: "Colored cursors show exactly who's working and where, in real time.",
  },
  {
    icon: <CloudDoneOutlined fontSize="small" />,
    title: "Never lose your place",
    description: "Boards save automatically, so you can pick up right where you left off.",
  },
  {
    icon: <BoltOutlined fontSize="small" />,
    title: "Built for speed",
    description: "A low-latency sync layer keeps large boards responsive with a full team drawing at once.",
  },
];

const STEPS = [
  {
    icon: <AddCircleOutlined fontSize="small" />,
    title: "Start a board",
    description: "Spin up a blank canvas in a couple of clicks.",
  },
  {
    icon: <PersonAddOutlined fontSize="small" />,
    title: "Invite your team",
    description: "Share a link and anyone can join the board instantly.",
  },
  {
    icon: <Create fontSize="small" />,
    title: "Draw, plan, ship",
    description: "Sketch ideas, move things around, and watch changes appear for everyone.",
  },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <Box sx={{ bgcolor: tokens.canvas, fontFamily: FONT_UI, overflowX: "hidden" }}>
      {/* ---------- Nav ---------- */}
      <Box
        component="header"
        sx={{ position: "sticky", top: 0, zIndex: 10, bgcolor: tokens.surface, borderBottom: `1px solid ${tokens.hairline}` }}
      >
        <Container maxWidth="lg">
          <Stack direction="row" sx={{ height: 72, alignItems: "center", justifyContent: "space-between" }}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: "8px",
                  bgcolor: tokens.brand,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography sx={{ color: "#fff", fontWeight: 700, fontFamily: FONT_UI, fontSize: 15 }}>C</Typography>
              </Box>
              <Typography sx={{ fontWeight: 600, fontFamily: FONT_UI, fontSize: 17, color: tokens.ink }}>
                CapCanvo
              </Typography>
            </Stack>

            <Stack direction="row" spacing={4} sx={{ display: { xs: "none", md: "flex" }, alignItems: "center" }}>
              <Typography
                component="a"
                href="#features"
                sx={{ fontFamily: FONT_UI, fontSize: 14, color: tokens.slate, textDecoration: "none", "&:hover": { color: tokens.ink } }}
              >
                Features
              </Typography>
              <Typography
                component="a"
                href="#how-it-works"
                sx={{ fontFamily: FONT_UI, fontSize: 14, color: tokens.slate, textDecoration: "none", "&:hover": { color: tokens.ink } }}
              >
                How it works
              </Typography>
            </Stack>

            <SignedOut>
              <SignInButton mode="modal">
                <Button
                  variant="contained"
                  sx={{
                    bgcolor: tokens.brand,
                    textTransform: "none",
                    fontFamily: FONT_UI,
                    fontWeight: 600,
                    borderRadius: "10px",
                    px: 2.5,
                    boxShadow: "none",
                    "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
                  }}
                >
                  Sign in
                </Button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <Button
                variant="contained"
                onClick={() => navigate("/dashboard")}
                sx={{
                  bgcolor: tokens.brand,
                  textTransform: "none",
                  fontFamily: FONT_UI,
                  fontWeight: 600,
                  borderRadius: "10px",
                  px: 2.5,
                  boxShadow: "none",
                  "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
                }}
              >
                Dashboard
              </Button>
            </SignedIn>
          </Stack>
        </Container>
      </Box>

      {/* ---------- Hero ---------- */}
      <Container maxWidth="lg" sx={{ pt: { xs: 8, md: 12 }, pb: { xs: 8, md: 10 } }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={{ xs: 6, md: 4 }} sx={{ alignItems: "center" }}>
          <Box sx={{ flex: 1 }}>
            <Typography
              component="h1"
              sx={{
                fontFamily: FONT_UI,
                fontWeight: 700,
                fontSize: { xs: 34, md: 48 },
                color: tokens.ink,
                lineHeight: 1.15,
                letterSpacing: "-0.5px",
              }}
            >
              Where your team's ideas meet in real time
            </Typography>
            <Typography sx={{ fontFamily: FONT_UI, fontSize: 17, color: tokens.slate, mt: 3, maxWidth: 480, lineHeight: 1.6 }}>
              CapCanvo is a shared canvas for sketching, planning, and building together. Every stroke,
              shape, and note syncs instantly across everyone in the room.
            </Typography>
            <Stack direction="row" spacing={2} useFlexGap sx={{ mt: 4, flexWrap: "wrap" }}>
              <SignedOut>
                <SignInButton mode="modal">
                  <Button
                    variant="contained"
                    size="large"
                    sx={{
                      bgcolor: tokens.brand,
                      textTransform: "none",
                      fontFamily: FONT_UI,
                      fontWeight: 600,
                      borderRadius: "10px",
                      px: 3.5,
                      py: 1.3,
                      boxShadow: "none",
                      "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
                    }}
                  >
                    Get started
                  </Button>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => navigate("/dashboard")}
                  sx={{
                    bgcolor: tokens.brand,
                    textTransform: "none",
                    fontFamily: FONT_UI,
                    fontWeight: 600,
                    borderRadius: "10px",
                    px: 3.5,
                    py: 1.3,
                    boxShadow: "none",
                    "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
                  }}
                >
                  Go to dashboard
                </Button>
              </SignedIn>
              <Button
                component="a"
                href="#how-it-works"
                variant="outlined"
                size="large"
                sx={{
                  textTransform: "none",
                  fontFamily: FONT_UI,
                  fontWeight: 600,
                  borderRadius: "10px",
                  px: 3,
                  py: 1.3,
                  borderColor: tokens.hairline,
                  color: tokens.ink,
                  "&:hover": { borderColor: tokens.brand, bgcolor: tokens.brandSoft },
                }}
              >
                See how it works
              </Button>
            </Stack>
          </Box>

          <Box sx={{ flex: 1, width: "100%" }}>
            {/* Stylized product mockup — not a real screenshot */}
            <Paper
              elevation={0}
              sx={{
                borderRadius: "16px",
                border: `1px solid ${tokens.hairline}`,
                overflow: "hidden",
                boxShadow: "0 24px 60px rgba(20,22,30,0.10)",
              }}
            >
              <Box
                sx={{
                  height: 34,
                  bgcolor: tokens.canvas,
                  borderBottom: `1px solid ${tokens.hairline}`,
                  display: "flex",
                  alignItems: "center",
                  px: 1.5,
                  gap: 0.75,
                }}
              >
                {[0, 1, 2].map((i) => (
                  <Box key={i} sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: tokens.hairline }} />
                ))}
                <Box
                  sx={{
                    ml: "auto",
                    mr: "auto",
                    px: 2,
                    py: 0.3,
                    borderRadius: "6px",
                    bgcolor: tokens.surface,
                    border: `1px solid ${tokens.hairline}`,
                  }}
                >
                  <Typography sx={{ fontFamily: FONT_MONO, fontSize: 11, color: tokens.slate }}>
                    capcanvo.app/board/team-standup
                  </Typography>
                </Box>
              </Box>

              <Box
                sx={{
                  position: "relative",
                  height: { xs: 260, md: 340 },
                  backgroundColor: tokens.canvas,
                  backgroundImage: `radial-gradient(${tokens.hairline} 1px, transparent 1px)`,
                  backgroundSize: "20px 20px",
                }}
              >
                <Box sx={{ position: "absolute", top: "20%", left: "12%", width: 90, height: 60, border: `2.5px solid ${PRESENCE_COLORS[0]}`, borderRadius: "8px" }} />
                <Box sx={{ position: "absolute", top: "48%", left: "38%", width: 70, height: 70, border: `2.5px solid ${PRESENCE_COLORS[2]}`, borderRadius: "50%" }} />
                <Box sx={{ position: "absolute", top: "22%", left: "58%", width: 110, height: 46, border: `2.5px solid ${PRESENCE_COLORS[3]}`, borderRadius: "8px" }} />

                <Stack direction="row" spacing={0.5} sx={{ position: "absolute", top: "62%", left: "20%", alignItems: "center" }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: PRESENCE_COLORS[1], border: "2px solid #fff" }} />
                  <Box sx={{ px: 1, py: 0.2, borderRadius: "6px", bgcolor: PRESENCE_COLORS[1] }}>
                    <Typography sx={{ fontFamily: FONT_UI, fontSize: 10, color: "#fff", fontWeight: 600 }}>Maya</Typography>
                  </Box>
                </Stack>
                <Stack direction="row" spacing={0.5} sx={{ position: "absolute", top: "30%", left: "68%", alignItems: "center" }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: PRESENCE_COLORS[4], border: "2px solid #fff" }} />
                  <Box sx={{ px: 1, py: 0.2, borderRadius: "6px", bgcolor: PRESENCE_COLORS[4] }}>
                    <Typography sx={{ fontFamily: FONT_UI, fontSize: 10, color: "#fff", fontWeight: 600 }}>Theo</Typography>
                  </Box>
                </Stack>
              </Box>
            </Paper>
          </Box>
        </Stack>
      </Container>

      {/* ---------- Features ---------- */}
      <Box
        id="features"
        sx={{ bgcolor: tokens.surface, borderTop: `1px solid ${tokens.hairline}`, borderBottom: `1px solid ${tokens.hairline}`, py: { xs: 8, md: 10 } }}
      >
        <Container maxWidth="lg">
          <Typography sx={{ fontFamily: FONT_UI, fontWeight: 700, fontSize: { xs: 26, md: 32 }, color: tokens.ink, textAlign: "center" }}>
            What you get on every board
          </Typography>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
              gap: 3,
              mt: 6,
            }}
          >
            {FEATURES.map((f, i) => (
              <Box
                key={f.title}
                sx={{
                  p: 3,
                  borderRadius: "12px",
                  border: `1px solid ${tokens.hairline}`,
                  borderTop: `3px solid ${PRESENCE_COLORS[i % PRESENCE_COLORS.length]}`,
                }}
              >
                <Box sx={{ color: tokens.brand, mb: 1.5 }}>{f.icon}</Box>
                <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 15.5, color: tokens.ink, mb: 0.75 }}>
                  {f.title}
                </Typography>
                <Typography sx={{ fontFamily: FONT_UI, fontSize: 14, color: tokens.slate, lineHeight: 1.55 }}>
                  {f.description}
                </Typography>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ---------- How it works ---------- */}
      <Container id="how-it-works" maxWidth="lg" sx={{ py: { xs: 8, md: 10 } }}>
        <Typography sx={{ fontFamily: FONT_UI, fontWeight: 700, fontSize: { xs: 26, md: 32 }, color: tokens.ink, textAlign: "center", mb: 6 }}>
          From blank canvas to shipped idea
        </Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={4} sx={{ justifyContent: "center" }}>
          {STEPS.map((s, i) => (
            <Stack key={s.title} spacing={1.5} sx={{ flex: 1, maxWidth: 320 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: "9px",
                    bgcolor: tokens.brandSoft,
                    color: tokens.brand,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {s.icon}
                </Box>
                <Typography sx={{ fontFamily: FONT_MONO, fontSize: 12, color: tokens.slate }}>Step {i + 1}</Typography>
              </Stack>
              <Typography sx={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 16, color: tokens.ink }}>{s.title}</Typography>
              <Typography sx={{ fontFamily: FONT_UI, fontSize: 14, color: tokens.slate, lineHeight: 1.55 }}>
                {s.description}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Container>

      {/* ---------- Final CTA ---------- */}
      <Box sx={{ bgcolor: tokens.ink, py: { xs: 8, md: 10 } }}>
        <Container maxWidth="sm" sx={{ textAlign: "center" }}>
          <Typography sx={{ fontFamily: FONT_UI, fontWeight: 700, fontSize: { xs: 24, md: 30 }, color: "#fff" }}>
            Start sketching with your team
          </Typography>
          <Typography sx={{ fontFamily: FONT_UI, fontSize: 15, color: "rgba(255,255,255,0.65)", mt: 1.5 }}>
            Free to try, right in your browser. Nothing to install.
          </Typography>
          <Box sx={{ mt: 4 }}>
            <SignedOut>
              <SignInButton mode="modal">
                <Button
                  variant="contained"
                  size="large"
                  sx={{
                    bgcolor: tokens.brand,
                    textTransform: "none",
                    fontFamily: FONT_UI,
                    fontWeight: 600,
                    borderRadius: "10px",
                    px: 4,
                    py: 1.3,
                    boxShadow: "none",
                    "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
                  }}
                >
                  Get started
                </Button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <Button
                variant="contained"
                size="large"
                onClick={() => navigate("/dashboard")}
                sx={{
                  bgcolor: tokens.brand,
                  textTransform: "none",
                  fontFamily: FONT_UI,
                  fontWeight: 600,
                  borderRadius: "10px",
                  px: 4,
                  py: 1.3,
                  boxShadow: "none",
                  "&:hover": { bgcolor: tokens.brandHover, boxShadow: "none" },
                }}
              >
                Go to dashboard
              </Button>
            </SignedIn>
          </Box>
        </Container>
      </Box>

      {/* ---------- Footer ---------- */}
      <Box sx={{ bgcolor: tokens.surface, py: 4 }}>
        <Container maxWidth="lg">
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between" }}>
            <Typography sx={{ fontFamily: FONT_UI, fontSize: 13, color: tokens.slate }}>
              © {new Date().getFullYear()} CapCanvo
            </Typography>
            <Typography sx={{ fontFamily: FONT_MONO, fontSize: 11, color: tokens.slate }}>
              React · TypeScript · .NET · SignalR · Redis
            </Typography>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}
