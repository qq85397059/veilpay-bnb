#!/usr/bin/env python3
"""Render pitch slides (1280x720) with real demo values, then assemble pitch.mp4 via ffmpeg."""
import json, subprocess, textwrap, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
demo = json.loads(subprocess.check_output(
    ["node", "scripts/demo_values.mjs"], cwd=ROOT, text=True))

BG, CARD, TEXT, MUTED, ACCENT, PURPLE = "#0b0e14", "#141a26", "#e8ecf4", "#93a0b8", "#f0b90b", "#7c5cff"
def font(size, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{name}", size)
def mono(size):
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", size)

slides = [
    ("VeilPay BNB", "Share a payment link,\nnot your wallet history.",
     "Private payment intents for BNB Smart Chain\npowered by AnomaPay Pay Addresses.\nBNB Privacy Hackathon — AnomaPay track."),
    ("The problem", "Getting paid on BSC\npublishes your finances.",
     "A plain transfer exposes your EVM address, balances,\ncounterparties and every amount you have ever received.\nFreelancers, merchants and payroll all leak their graph."),
    ("Step 1 — private identity", "A Pay Address, generated\nlocally in your browser.",
     f"AnomaPay SDK createUserKeyring() → getPayAddressFromKeyring()\n\n{demo['payAddress'][:48]}…\n\nPublic keys only. No EVM wallet revealed.\nPrivate keys never leave the tab."),
    ("Step 2 — intent link", "Amount + memo live\nin the URL fragment.",
     f"{demo['link'][:56]}…\n\n25 USDT on BSC (chainId 56) · “Invoice #1042”\nFragments are never sent to a server —\nthe request exists only between payer and payee."),
    ("Step 3 — payer validates", "Valid address, matching\nfingerprint, then pay.",
     f"isValidPayAddress() ✓   fingerprint {demo['fingerprint']}\n\nSettlement is a shielded AnomaPay transfer:\namount and parties hidden on-chain.\nExpired or tampered links are rejected."),
    ("VeilPay BNB", "Private payments,\nmade easy on BNB Chain.",
     "Live demo: qq85397059.github.io/veilpay-bnb\nCode: github.com/qq85397059/veilpay-bnb\nTests: 4/4 passing against the real AnomaPay SDK."),
]

os.makedirs(f"{ROOT}/pitch_frames", exist_ok=True)
for i, (kicker, title, body) in enumerate(slides):
    img = Image.new("RGB", (1280, 720), BG)
    d = ImageDraw.Draw(img)
    d.ellipse([980, -220, 1460, 260], fill="#241b4d")
    d.rounded_rectangle([70, 60, 1210, 660], radius=28, fill=CARD, outline="#26304a", width=2)
    d.text((120, 105), kicker.upper(), font=font(26, True), fill=ACCENT)
    d.multiline_text((120, 160), title, font=font(58, True), fill=TEXT, spacing=10)
    d.multiline_text((120, 360), body, font=font(29), fill=MUTED, spacing=12)
    d.text((120, 605), f"VeilPay BNB · {i+1}/{len(slides)}", font=mono(22), fill=PURPLE)
    img.save(f"{ROOT}/pitch_frames/slide{i}.png")

# 12s per slide, silent audio track for player compatibility
inputs, filt = [], []
for i in range(len(slides)):
    inputs += ["-loop", "1", "-t", "12", "-i", f"{ROOT}/pitch_frames/slide{i}.png"]
concat = "".join(f"[{i}:v]" for i in range(len(slides))) + f"concat=n={len(slides)}:v=1:a=0,fps=30,format=yuv420p[v]"
subprocess.check_call(["ffmpeg", "-y", *inputs,
    "-f", "lavfi", "-t", str(12 * len(slides)), "-i", "anullsrc=r=44100:cl=stereo",
    "-filter_complex", concat, "-map", "[v]", "-map", f"{len(slides)}:a",
    "-c:v", "libx264", "-c:a", "aac", "-shortest", f"{ROOT}/pitch.mp4"],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print("pitch.mp4 written")
