# An org's .mcp.json as Codex TOML (G106). Codex expands no ${VAR} and forwards a variable only under its own name, so a server
# whose env names one starts through sh, which fills it in (G111). Limit: a ${VAR} in args or url stays as written.
def table: "{" + (map("\(.key | tojson) = \(.value | tojson)") | join(", ")) + "}";
def has_var: .value | contains("${");
def is_var($prefix): .value | test("^" + $prefix + "\\$\\{\\w+\\}$");
def var_name: .value | capture("\\$\\{(?<n>\\w+)").n;
# Inside double quotes sh reads only ${...}; every other special character is kept as text.
def export_line: "export \(.key)=\"\(.value | gsub("(?<c>[\"\\\\`]|\\$(?!\\{))"; "\\\(.c)"))\"; ";

def remote: (.headers // {} | to_entries) as $h
  | "url = \(.url | tojson)",
    ($h[] | select(.key == "Authorization" and is_var("Bearer ")) | "bearer_token_env_var = \(var_name | tojson)"),
    ($h | map(select(has_var | not)) | select(length > 0) | "http_headers = \(table)"),
    ($h | map(select(is_var("")) | .value = var_name) | select(length > 0) | "env_http_headers = \(table)");

def stdio: (.env // {} | to_entries) as $e | ($e | map(select(has_var))) as $v
  | (if $v == [] then . else
      .args = ["-c", ($v | map(export_line) | add) + "exec \"$@\"", "sh", .command] + (.args // []) | .command = "sh" end)
  | "command = \(.command | tojson)",
    "args = \(.args // [] | tojson)",
    ($e | map(select(has_var | not)) | select(length > 0) | "env = \(table)"),
    ([$v[].value | scan("\\$\\{(\\w+)")[0]] | unique | select(length > 0) | "env_vars = \(tojson)");

.mcpServers // {} | to_entries[] | "[mcp_servers.\(.key | tojson)]", (.value | if .url then remote else stdio end), ""
