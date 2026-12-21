#!/usr/bin/env python3
"""Install clinic edge limits without replacing the existing Nginx site.

Run with sudo on the reviewed server. The HTTP destination must already be
included by nginx.conf's http context; nginx -t validates that before reload.
Backups live outside sites-enabled/conf.d so wildcard includes cannot load them.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from datetime import datetime, timezone
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tempfile


DOMAIN = "mysunshineclinic.com"
BEGIN = "# BEGIN SUNSHINE SECURITY"
END = "# END SUNSHINE SECURITY"
MANAGED = """
    # BEGIN SUNSHINE SECURITY
    limit_req zone=sunshine_chat burst=9 nodelay;
    limit_req zone=sunshine_login burst=4 nodelay;
    limit_req_status 429;
    limit_req_log_level warn;
    access_log /var/log/nginx/access.log combined if=$sunshine_access_loggable;
    error_page 429 = @sunshine_rate_limited;

    location @sunshine_rate_limited {
        default_type application/json;
        add_header Retry-After 60 always;
        add_header Cache-Control "no-store" always;
        return 429 $sunshine_rate_response;
    }
    # END SUNSHINE SECURITY
"""


@dataclass
class Token:
    value: str
    start: int
    end: int
    punctuation: bool = False


@dataclass
class Directive:
    words: list[str]
    start: int
    end: int
    opening: int | None = None
    children: list[Directive] | None = None


def tokens(source: str) -> list[Token]:
    """Retain source offsets while ignoring comments and quoted braces."""
    result = []
    i = 0
    while i < len(source):
        if source[i].isspace():
            i += 1
            continue
        if source[i] == "#":
            end = source.find("\n", i)
            i = len(source) if end < 0 else end + 1
            continue
        start = i
        if source[i] in "{};":
            result.append(Token(source[i], i, i + 1, True))
            i += 1
            continue
        value = ""
        while i < len(source) and not source[i].isspace() and source[i] not in "{};#":
            char = source[i]
            if char in "\"'":
                quote = char
                i += 1
                while i < len(source) and source[i] != quote:
                    if source[i] == "\\" and i + 1 < len(source):
                        i += 1
                    value += source[i]
                    i += 1
                if i == len(source):
                    raise ValueError("Unterminated quoted Nginx value")
                i += 1
            elif char == "\\" and i + 1 < len(source):
                value += source[i + 1]
                i += 2
            elif source.startswith("${", i):
                end = source.find("}", i + 2)
                if end < 0:
                    raise ValueError("Unterminated Nginx variable")
                value += source[i:end + 1]
                i = end + 1
            else:
                value += char
                i += 1
        result.append(Token(value, start, i))
    return result


def parse(source: str) -> list[Directive]:
    stream = tokens(source)
    index = 0

    def context(nested: bool = False) -> tuple[list[Directive], int]:
        nonlocal index
        result = []
        while index < len(stream):
            if stream[index].punctuation and stream[index].value == "}":
                if not nested:
                    raise ValueError("Unexpected closing Nginx brace")
                closing = stream[index].end
                index += 1
                return result, closing
            head = []
            while index < len(stream) and not stream[index].punctuation:
                head.append(stream[index])
                index += 1
            if not head or index == len(stream):
                raise ValueError("Incomplete Nginx directive")
            delimiter = stream[index]
            index += 1
            node = Directive([item.value for item in head], head[0].start, delimiter.end)
            if delimiter.value == "{":
                node.opening = delimiter.end
                node.children, node.end = context(True)
            elif delimiter.value != ";":
                raise ValueError("Missing Nginx directive terminator")
            result.append(node)
        if nested:
            raise ValueError("Unclosed Nginx block")
        return result, len(source)

    return context()[0]


def clinic_server(source: str) -> Directive:
    matches = []
    for node in parse(source):
        if node.words != ["server"] or node.children is None:
            continue
        names = [item.words[1:] for item in node.children if item.words[0] == "server_name"]
        tls = any(
            item.words[0] == "listen" and "ssl" in item.words[2:]
            and (item.words[1] == "443" or item.words[1].endswith(":443"))
            for item in node.children if len(item.words) > 1
        )
        if names == [[DOMAIN]] and tls:
            matches.append(node)
    if len(matches) != 1:
        raise ValueError("Expected exactly one TLS server with server_name " + DOMAIN)
    return matches[0]


def secure_site(source: str) -> str:
    server = clinic_server(source)
    body = source[server.start:server.end]
    if body.count(BEGIN) != body.count(END) or body.count(BEGIN) > 1:
        raise ValueError("Ambiguous Sunshine security markers")
    if BEGIN in body:
        pattern = r"\n[ \t]*" + re.escape(BEGIN) + r"\n.*?^[ \t]*" + re.escape(END) + r"\n"
        body, count = re.subn(pattern, "", body, flags=re.M | re.S)
        if count != 1:
            raise ValueError("Malformed Sunshine security markers")
        source = source[:server.start] + body + source[server.end:]
        server = clinic_server(source)

    edits = [(server.opening, server.opening, MANAGED)]

    def visit(block: Directive) -> None:
        local = block.children or []
        for node in local:
            if node.words[0].startswith("limit_req"):
                raise ValueError("Existing rate limits require manual review")
            if node.words[0] == "access_log":
                raise ValueError("Existing access logs require manual review")
            if node.words[0] == "error_page" and "429" in node.words[1:]:
                raise ValueError("Existing 429 handler requires manual review")
            if block is not server and node.words[0] == "error_page":
                raise ValueError("Nested error_page inheritance requires manual review")
            if node.words[:2] == ["location", "@sunshine_rate_limited"]:
                raise ValueError("Existing Sunshine error location requires manual review")
        proxied = any(node.words[0] == "proxy_pass" for node in local)
        if proxied and any(node.words[0] == "include" for node in local):
            raise ValueError("Proxy includes require manual review of forwarded headers")
        missing = []
        for header in ("X-Forwarded-For", "X-Real-IP"):
            matches = [node for node in local if len(node.words) >= 2
                       and node.words[0] == "proxy_set_header"
                       and node.words[1].lower() == header.lower()]
            for index, node in enumerate(matches):
                edits.append((node.start, node.end,
                              f"proxy_set_header {header} $remote_addr;" if index == 0 else ""))
            if proxied and not matches:
                missing.append(f"        proxy_set_header {header} $remote_addr;\n")
        if missing:
            edits.append((block.opening, block.opening, "\n" + "".join(missing)))
        for node in local:
            if node.children is not None:
                visit(node)

    visit(server)
    for start, end, replacement in sorted(edits, reverse=True):
        source = source[:start] + replacement + source[end:]
    parse(source)
    return source


def atomic_write(path: Path, content: bytes, previous: os.stat_result | None) -> None:
    descriptor, temporary = tempfile.mkstemp(prefix="." + path.name + ".", dir=path.parent)
    try:
        with os.fdopen(descriptor, "wb") as output:
            output.write(content)
            output.flush()
            os.fsync(output.fileno())
        os.chmod(temporary, stat.S_IMODE(previous.st_mode) if previous else 0o644)
        if previous:
            os.chown(temporary, previous.st_uid, previous.st_gid)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def install(args: argparse.Namespace) -> None:
    site = args.site.resolve(strict=True)
    snippet = args.http_destination.resolve()
    if not site.is_file() or (snippet.exists() and not snippet.is_file()) or site == snippet:
        raise ValueError("Site and HTTP destination must be distinct regular files")
    if not snippet.parent.is_dir():
        raise ValueError("HTTP destination directory must already exist")
    site_original = site.read_bytes()
    desired = {
        site: secure_site(site_original.decode("utf-8")).encode("utf-8"),
        snippet: args.http_snippet.read_bytes(),
    }
    changes = []
    for path, content in desired.items():
        previous = path.stat() if path.exists() else None
        original = site_original if path == site else (path.read_bytes() if previous else None)
        if original != content:
            changes.append((path, original, previous, content))
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S.%fZ") + f"-{os.getpid()}"
    if changes:
        args.backup_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
        for index, (path, original, _, _) in enumerate(changes):
            if original is not None:
                backup = args.backup_dir / f"{path.name}.{timestamp}.{index}.bak"
                shutil.copy2(path, backup)
                print("Backup:", backup)
    written = []
    try:
        for path, original, previous, content in changes:
            current = path.read_bytes() if path.exists() else None
            if current != original:
                raise RuntimeError("Configuration changed during installation: " + str(path))
            atomic_write(path, content, previous)
            written.append((path, original, previous))
        subprocess.run([args.nginx, "-t"], check=True, timeout=30)
        if args.reload:
            subprocess.run([args.nginx, "-s", "reload"], check=True, timeout=30)
    except (OSError, RuntimeError, subprocess.SubprocessError):
        for path, original, previous in reversed(written):
            if original is None:
                path.unlink()
            else:
                atomic_write(path, original, previous)
        print("Restored changed files; installation did not complete.", file=sys.stderr)
        raise
    print("Validated Nginx configuration" + (" and requested reload." if args.reload
                                           else "; not reloaded (use --reload explicitly)."))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=Path("/etc/nginx/sites-enabled/clinic"))
    parser.add_argument("--http-snippet", type=Path,
                        default=Path(__file__).resolve().parents[1] / "deployment/nginx-security.conf")
    parser.add_argument("--http-destination", type=Path,
                        default=Path("/etc/nginx/conf.d/sunshine-security.conf"))
    parser.add_argument("--backup-dir", type=Path, default=Path("/etc/nginx/sunshine-security-backups"))
    parser.add_argument("--nginx", default="nginx", help="Nginx executable (no shell is used)")
    parser.add_argument("--reload", action="store_true", help="Reload only after nginx -t succeeds")
    try:
        install(parser.parse_args())
        return 0
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        print("Nginx security installation failed:", error, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
