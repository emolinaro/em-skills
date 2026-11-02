require "fileutils"
require "json"
require "open3"
require "pathname"
require "tmpdir"

ROOT = Pathname.new(__dir__).parent.realpath
SKILLS = ROOT.join("skills").children.select { |path| path.join("SKILL.md").file? }.map { |path| path.basename.to_s }.sort
# Expected public locations are independent of the installer's path resolver.
ROOTS = { "pi" => ".pi/agent/skills", "opencode" => ".config/opencode/skills",
          "codex" => ".codex/skills", "claude-code" => ".claude/skills" }.freeze
MECHANISMS = { "chrome-devtools-axi" => "chrome-devtools-axi", "gh-axi" => "gh-axi",
               "lavish-axi" => "lavish", "quota-axi" => "quota-axi", "tasks-axi" => "tasks-axi" }.freeze
DOTFILES = "https://github.com/emolinaro/dotfiles".freeze
SHIPPED_SKILLS = Pathname.new(ENV.fetch("HOME")).join(".agents/skills")

def assert(condition, message)
  raise message unless condition
end

def snapshot(root)
  root.glob("**/*", File::FNM_DOTMATCH).sort.each_with_object({}) do |path, result|
    next if path.cleanpath == root || %w[. ..].include?(path.basename.to_s)

    stat = path.lstat
    result[path.relative_path_from(root).to_s] = [stat.ftype, stat.ino, stat.mode, stat.mtime,
                                                path.symlink? ? path.readlink.to_s : (path.file? ? path.binread : nil)]
  end
end

def installed_command(name)
  path = ENV.fetch("PATH").split(File::PATH_SEPARATOR).map { |dir| Pathname.new(dir).join(name) }
            .find { |candidate| candidate.file? && candidate.executable? }
  assert(path, "missing CLI #{name}; install prerequisites through #{DOTFILES}")
  path.realpath
end

def link_shipped_skills(home)
  MECHANISMS.each_value do |name|
    source = SHIPPED_SKILLS.join(name, "SKILL.md")
    assert(source.file?, "missing skill shim #{name}/SKILL.md; install prerequisites through #{DOTFILES}")
    destination = home.join(".agents/skills", name)
    FileUtils.mkdir_p(destination)
    File.symlink(source.realpath, destination.join("SKILL.md"))
  end
end

def mechanism_path(scratch, label, omit: nil)
  bin = scratch.join(label)
  FileUtils.mkdir_p(bin)
  (MECHANISMS.keys + %w[bash node]).each do |name|
    File.symlink(installed_command(name), bin.join(name)) unless name == omit
  end
  # Keep only system utilities plus selected real executables, never the
  # caller's tool directories. No tool is removed from the actual installation.
  "#{bin}:/usr/bin:/bin"
end

def invoke(scratch, home, *args, command: ROOT.join("install/skills"), overrides: {}, success: true, exit_code: nil, read_only: false)
  env = { "PATH" => ENV.fetch("PATH"), "HOME" => home.to_s,
          "TMPDIR" => scratch.to_s, "XDG_CONFIG_HOME" => home.join(".config").to_s,
          "XDG_DATA_HOME" => home.join(".local/share").to_s,
          "XDG_CACHE_HOME" => home.join(".cache").to_s,
          "XDG_STATE_HOME" => home.join(".local/state").to_s }.merge(overrides)
  # Assert all effective config destinations are within this test's tree even
  # if the invoking shell has real-home agent overrides or credentials set.
  env.reject { |key, _| key == "PATH" }.each do |key, value|
    assert(Pathname.new(value).cleanpath.to_s.start_with?("#{scratch}/") || value == scratch.to_s,
           "#{key} escaped temporary tree: #{value}")
  end
  argv = [command.to_s, *args]
  if File.executable?("/usr/bin/sandbox-exec")
    profile = "(version 1)(allow default)(deny network*)(deny file-write*)(allow file-write* (literal \"/dev/null\"))"
    profile += "(allow file-write* (subpath #{scratch.to_s.to_json}))" unless read_only
    argv = ["/usr/bin/sandbox-exec", "-p", profile, *argv]
  end
  output, status = Open3.capture2e(env, *argv, chdir: scratch.to_s, unsetenv_others: true)
  assert(status.success? == success, "unexpected exit #{status.exitstatus}: #{argv.inspect}\n#{output}")
  assert(status.exitstatus == exit_code, "expected exit #{exit_code}, got #{status.exitstatus}: #{output}") if exit_code
  output
end

Dir.mktmpdir("em-skills-tooling-") do |dir|
  scratch = Pathname.new(dir).realpath
  home = scratch.join("home")
  FileUtils.mkdir_p(home)
  invoke(scratch, home, command: ROOT.join("scripts/lint-skills"))

  # Execute lint against copied artifacts, checking its diagnostic contract.
  fixture = scratch.join("fixture")
  FileUtils.mkdir_p(fixture)
  %w[scripts skills registry.yaml sources.yaml].each { |name| FileUtils.cp_r(ROOT.join(name), fixture) }
  skill = fixture.join("skills/qa/SKILL.md")
  original = skill.read
  reference = fixture.join("skills/prototype/references/logic.md")
  reference_original = reference.read
  cases = {
    "dangling reference" => "\n[missing reference](references/missing.md)\n",
    "agent-specific config path" => "\nLoad ~/.claude/skills/example/SKILL.md.\n",
    "agent-specific harness name" => "\nStart a fresh Pi session.\n",
    "agent-specific tool name" => "\nUse the Read tool, then Bash.\n",
    "router or bootstrap dependency" => "\nThe bootstrap hook loads this skill.\n"
  }
  cases.each do |diagnostic, addition|
    skill.write(original + addition)
    output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
    assert(output.include?("skills/qa/SKILL.md") && output.include?(diagnostic), "lint omitted #{diagnostic}: #{output}")
  end
  %w[user-invocable argument-hint tools model allowed-tools disable-model-invocation license compatibility metadata custom-key].each do |key|
    skill.write(original.sub("---\n", "---\n#{key}: value\n"))
    output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
    assert(output.include?("skills/qa/SKILL.md: non-portable frontmatter key #{key}"), "lint omitted key #{key}")
  end
  skill.write(original)
  [".pi/skills", ".codex/skills", ".opencode/skills", "~/.config/opencode/skills", "CLAUDE.md", "$CODEX_HOME/skills"].each do |path|
    reference.write(reference_original + "\nLoad #{path}.\n")
    output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
    assert(output.include?("references/logic.md") && output.include?("agent-specific config path"), "lint accepted reference path #{path}")
  end
  reference.write(reference_original + "\nRead the result. Write a test. Edit the explanation; read and write files.\n")
  skill.write(original + "\nRead the output and write a report.\n")
  invoke(scratch, home, command: fixture.join("scripts/lint-skills"))
  reference.write(reference_original)

  # Mechanism ownership is checked in the body, not satisfied by a description
  # or a different tool. Pure product prose and authorization gates stay valid.
  frontmatter = original[/\A---\n.*?\n---\n/m]
  mechanism_cases = {
    "chrome-devtools-axi" => ["Open the browser and inspect the page.", "Capture screenshots at both viewport sizes.",
                               "Go to the website and fill the form.", "Click through the checkout flow.",
                               "Fill the login form and submit.", "Take a snapshot of the page after each step.",
                               "Click a button in the browser and verify the result.", "Reload the page and take a screenshot.",
                               "Scroll the web page and read the URL.", "Fill in the web app's sign-up form.",
                               "Check the login form for validation errors."],
    "gh-axi" => ["Read the pull request comments.", "Use the forge to list issues.", "Fetch the repository's open issues.",
                 "Approve the pull request after CI passes.", "Label the GitHub issue as a bug.",
                 "Assign the issue to the current owner.", "Reopen the pull request with a comment.",
                 "Triage the repository's open pull requests."],
    "lavish-axi" => ["Open a visual review surface for feedback.", "Build visual review surfaces for the findings."],
    "quota-axi" => ["Read the remaining quota.", "Check quota usage before starting."],
    "tasks-axi" => ["Read the backlog state.", "Update the backlog with the next task."]
  }
  mechanism_cases.each do |owner, bodies|
    bodies.each do |body|
      skill.write(frontmatter + "\n#{body}\n")
      output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
      assert(output.include?("skills/qa/SKILL.md:") && output.include?("mechanism owner required: #{owner}"),
             "lint omitted owner #{owner}: #{output}")
      skill.write(frontmatter + "\n#{body} Use `#{owner}`.\n")
      invoke(scratch, home, command: fixture.join("scripts/lint-skills"))
    end
  end
  contrast_cases = [
    ["chrome-devtools-axi", "Never test against production", "open the staging website instead."],
    ["gh-axi", "Never read the local mirror", "fetch the issues from the forge instead."],
    ["quota-axi", "Never read the local mirror", "read the quota instead."],
    ["tasks-axi", "Never read the local mirror", "read the backlog instead."],
    ["lavish-axi", "Never test locally", "build a visual review surface instead."]
  ]
  contrast_cases.each do |owner, prohibition, action|
    [", ", ". ", "; "].each do |separator|
      body = prohibition + separator + action
      skill.write(frontmatter + "\n#{body}\n")
      output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
      assert(output.include?("mechanism owner required: #{owner}"), "contrastive action escaped #{owner}: #{body}: #{output}")
    end
    skill.write(frontmatter + "\n#{prohibition}, #{action} Use `#{owner}`.\n")
    invoke(scratch, home, command: fixture.join("scripts/lint-skills"))
  end
  exemplifier_cases = {
    "chrome-devtools-axi" => "Fill, %s The login form, and submit.",
    "gh-axi" => "Read key artifacts, %s Pull requests, from the forge.",
    "quota-axi" => "Check provider limits, %s Quota usage, before starting.",
    "tasks-axi" => "Update the items, %s Backlog entries, with the next task.",
    "lavish-axi" => "Present, %s Visual review surfaces, for the findings."
  }
  exemplifier_cases.each do |owner, template|
    %w[e.g. E.g. i.e. I.e.].each do |exemplifier|
      body = format(template, exemplifier)
      skill.write(frontmatter + "\n#{body}\n")
      output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
      assert(output.include?("mechanism owner required: #{owner}"), "exemplifier escaped #{owner}: #{body}: #{output}")
      skill.write(frontmatter + "\n#{body} Use `#{owner}`.\n")
      invoke(scratch, home, command: fixture.join("scripts/lint-skills"))
    end
  end

  # Accepted lexical boundaries, documented in README. These diagnostics are
  # intentional known limitations, not candidates for further calibration.
  known_limitations = {
    "Check the server logs for browser errors." => "chrome-devtools-axi"
  }
  known_limitations.each do |body, owner|
    skill.write(frontmatter + "\n#{body}\n")
    output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false, exit_code: 1)
    assert(output.include?("skills/qa/SKILL.md:") && output.include?("mechanism owner required: #{owner}"),
           "accepted lexical boundary changed: #{body}: #{output}")
  end
  # Accepted false negatives, documented in README. Conditional cannot and
  # may-not clauses are split like prohibitions, hiding a comma tail without
  # a contrastive marker. These are intentional accepted boundaries, not
  # desired enforcement.
  known_false_negatives = [
    "If the login form cannot be submitted, open the browser and reproduce the failure.",
    "If the pull request cannot be merged cleanly, list the issues that block it.",
    "When the quota cannot be read offline, read the quota before starting work.",
    "If the backlog cannot be parsed, update the backlog after the fix.",
    "If the findings cannot be summarized in text, build a visual review surface for them.",
    "The page may not load in CI, so open the website and check manually.",
    "The forge may not be reachable, so list the issues from the local mirror."
  ]
  known_false_negatives.each do |body|
    skill.write(frontmatter + "\n#{body}\n")
    output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), exit_code: 0)
    assert(!output.include?("mechanism owner required"),
           "conditional weak-modal boundary changed: #{body}: #{output}")
  end
  skill.write(frontmatter.sub("Use when", "Use when gh-axi is needed and") + "\nRead pull request comments with tasks-axi.\n")
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("mechanism owner required: gh-axi"), "description or wrong owner bypassed lint")
  skill.write(frontmatter + <<~TEXT)

    Read the source and review the local diff. Write a regression test.
    Browser compatibility is a product requirement. Quota limits affect billing.
    A backlog can contain product ideas. A forge is not a local Git checkout.
    Do not open a pull request without approval. Stop before pull-request creation.
    Buttons or commands for every meaningful event. Long and short labels.
    The specification, issue, acceptance criteria, and explicit exclusions.
    Reproduce each issue before editing. Handle data-loss issues before cosmetic items.
    The owner can approve a new minimum version. If evidence is incomplete, label the item as a question.
    Provide a stable URL parameter for each variant. Keep the checkout path short.
    Check the web server logs for errors. Check the URL in the configuration file before deploying.
    The documentation lives at https://docs.example.com/getting-started and api.example.com.
    Read package.json to find the entry point. See also www.example.com and settings.yaml.
    Check the site at https://example.com. The login form markup is defined in the template.
    Review config.yaml. The quarterly report covers i.e. the same period.
    Check the score of 2.5. The login form markup is defined in the template.
    Check the score of 10.5. The markup thresholds are documented in the template.
    Enter the value 3 in the U.S. The login form markup is defined in the template.
    The meeting starts at 5 p.m. The markup review follows the same agenda.
    The quarterly report covers e.g. the same period.
    The quarterly report covers E.g. the same period.
    The quarterly report covers I.e. the same period.
    Check the link target in the README. Use page objects to model the flows.
    Triage the issues found in the local test run.
    Enter the form data into the database migration. Select the form generator template in the CLI.
    Type the form fields into the seed file. Submit the form via the postal service.
    Check the form markup in the template file.
    You must not open the browser without approval. You should not fill the form during review.
    The agent must never click the button.
    - Never open the browser during setup. * Must not fill the login form unattended.
    1. Should not click through the checkout flow without a human decision.
    Nevertheless, the browser stays closed. Forever hold the browser path.
    Do not open a pull request without approval; the gate does not authorize pushing to the forge.
    Never open the browser, fill the login form, or read the quota without approval.
    Don't open the browser. You shall not read the forge. You may not read the quota.
    You cannot update the backlog. Never build a visual review surface without approval.
  TEXT
  invoke(scratch, home, command: fixture.join("scripts/lint-skills"))
  reference.write("Read the backlog state.\n")
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("references/logic.md:1: mechanism owner required: tasks-axi"), "reference escaped owner lint")
  reference.write("Read the backlog state with tasks-axi.\n")
  invoke(scratch, home, command: fixture.join("scripts/lint-skills"))
  skill.write(original)
  reference.write(reference_original)
  registry_file = fixture.join("registry.yaml")
  registry_original = registry_file.read
  registry_file.write(registry_original.sub("    owner_skill: lavish\n", "    owner_skill: lavish-axi\n"))
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("external owner lavish-axi must record shipped owner_skill lavish-axi"), "lint accepted mismatched shim ownership")
  registry_file.write(registry_original.sub("    owner_skill: lavish\n", ""))
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("external owner requires a local guide or shipped owner_skill"), "lint accepted an external owner without a skill")
  registry_file.write(registry_original)
  registry_file.write(registry_original.sub('    owner: "external:chrome-devtools-axi"', "    owner:"))
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("owner is required") && output.include?("must record shipped owner_skill"), "null owner crashed or lost diagnostics: #{output}")
  assert(!output.include?("NoMethodError"), "null owner raised a backtrace: #{output}")
  registry_file.write("")
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("registry.yaml: missing or unreadable"), "empty registry bypassed validation: #{output}")
  assert(!output.include?("NoMethodError") && !output.include?("undefined method"), "empty registry crashed: #{output}")
  registry_file.write(registry_original)
  sources_file = fixture.join("sources.yaml")
  sources_original = sources_file.read
  sources_file.write("")
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("sources.yaml: missing or unreadable"), "empty sources bypassed provenance validation: #{output}")
  sources_file.write(sources_original)
  start = sources_original.index("external_tools:\n")
  sources_file.write(sources_original[0...start] + "external_tools:\n  - chrome-devtools-axi\n  - gh-axi\n")
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("external owner chrome-devtools-axi must record shipped owner_skill"), "list external_tools crashed or lost diagnostics: #{output}")
  assert(!output.include?("TypeError") && !output.include?("no implicit conversion"), "list external_tools raised a backtrace: #{output}")
  sources_file.write(sources_original)
  skill.write(frontmatter + "\nOpen the browser but you must not click anything.\n")
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("mechanism owner required: chrome-devtools-axi"), "mixed clause escaped owner lint: #{output}")
  ["Fill the login form, and you must not submit it without approval.",
   "Do not merge yet, but read the pull request comments first.",
   "Never read the local mirror, rather fetch the issues from the forge.",
   "Never test against production, alternatively open the staging website.",
   "You must not fix it yourself, fetch the issues from the forge instead.",
   "- Open the browser but never click anything.",
   "1. Fill the login form, then stop before submitting.",
   "Nevertheless, open the browser and take the snapshot.",
   "Check the quota for providers whose limits must not be exceeded.",
   "Update the backlog for items that must not be automated yet.",
   "Open https://staging.example.com in the browser.",
   "Visit https://app.example.com in the browser.",
   "Open example.com in the browser.",
   "Open settings.json in the browser and click save.",
   "Read the pull request at https://github.com/org/repo/pull/12 and list issues.",
   "Open staging.example.com in the browser.",
   "Open sub.example.co.uk in the browser.",
   "Open, e.g., the login form.",
   "Never open https://example.com/admin. Use the staging browser instead.",
   "Never use the forge at https://github.com. List the issues.",
   "Never check https://quota.example.com. Read the quota now.",
   "Never update https://tasks.example.com. Read the backlog state after.",
   "Never open https://example.com. Build a visual review surface for the findings.",
   "Latency must not exceed 2.5. Then check the browser console for errors.",
   "Rate limits must not exceed 2.5. Read the quota now.",
   "Budgets must never exceed 2.5. Then read the backlog state.",
   "Cost must not exceed 2.5. Then open a visual review surface for the findings.",
   "Timeout must not exceed 1.5. Then open the web page and fill the form.",
   "Latency must not exceed 10.5. Then check the browser console for errors.",
   "You must not deploy in the U.S. Open the browser and verify the page.",
   "You must not merge in the U.S. Read the pull request comments.",
   "Limits must not change in the U.S. Read the quota now.",
   "Priorities must not shift in the U.S. Read the backlog state.",
   "You must not present in the U.S. Build a visual review surface.",
   "You must not deploy after 5 p.m. Open the browser and verify the page.",
   "Open the browser, e.g. Safari, and verify the page.",
   "Deploy after 5 p.m. and open the browser.",
   "Open ./settings.json in the browser and click save.",
   "Open ../reports/page.html in the browser.",
   "Navigate to ./web/index.html in the browser.",
   "Open pages, e.g. Twitter, in the browser.",
   "Read key artifacts, e.g. Pull requests, from the forge.",
   "Check provider limits, e.g. Quota usage, before starting.",
   "Update the items, e.g. Backlog entries, with the next task.",
   "Fill, e.g. The login form, and submit."].each do |body|
    skill.write(frontmatter + "\n#{body}\n")
    output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
    assert(output.include?("mechanism owner required:"), "mixed corpus clause escaped owner lint: #{body}: #{output}")
  end
  [["Never open https://example.com/admin. Use the staging browser instead.", "chrome-devtools-axi"],
   ["Never use the forge at https://github.com. List the issues.", "gh-axi"],
   ["Open staging.example.com in the browser.", "chrome-devtools-axi"],
   ["Open, e.g., the login form.", "chrome-devtools-axi"],
   ["Latency must not exceed 2.5. Then check the browser console for errors.", "chrome-devtools-axi"],
   ["Rate limits must not exceed 2.5. Read the quota now.", "quota-axi"],
   ["Latency must not exceed 10.5. Then check the browser console for errors.", "chrome-devtools-axi"],
   ["You must not deploy in the U.S. Open the browser and verify the page.", "chrome-devtools-axi"],
   ["Open the browser, e.g. Safari, and verify the page.", "chrome-devtools-axi"],
   ["Open ./settings.json in the browser and click save.", "chrome-devtools-axi"]].each do |body, owner|
    skill.write(frontmatter + "\n#{body} Use `#{owner}`.\n")
    invoke(scratch, home, command: fixture.join("scripts/lint-skills"))
  end
  skill.write(frontmatter + "\nMerge the pull request and you must not delete the branch afterwards.\n")
  output = invoke(scratch, home, command: fixture.join("scripts/lint-skills"), success: false)
  assert(output.include?("mechanism owner required: gh-axi"), "mixed forge clause escaped owner lint: #{output}")
  skill.write(original)
  registry_file.write(registry_original)
  puts "PASS lint: unnamed mechanisms rejected, owners and non-mechanism prose accepted"

  # Real dotfiles tools and real shipped shims, with all writes confined to
  # fixture setup. Verification itself must leave the entire HOME unchanged.
  mechanism_home = scratch.join("mechanisms")
  link_shipped_skills(mechanism_home)
  verify = ROOT.join("scripts/verify-mechanisms")
  full_path = mechanism_path(scratch, "mechanism-bin")
  before = snapshot(scratch)
  output = invoke(scratch, mechanism_home, command: verify,
                  overrides: { "PATH" => full_path, "LAVISH_AXI_STATE_DIR" => scratch.join("unused-lavish-state").to_s },
                  exit_code: 0, read_only: true)
  assert(output.include?("5 CLIs and 5 skill shims"), "verification omitted success summary: #{output}")
  assert(snapshot(scratch) == before, "verification changed the filesystem")
  before = snapshot(mechanism_home)
  MECHANISMS.each do |cli, shim|
    missing_path = mechanism_path(scratch, "without-#{cli}", omit: cli)
    output = invoke(scratch, mechanism_home, command: verify, overrides: { "PATH" => missing_path }, success: false, exit_code: 1, read_only: true)
    assert(output.include?("missing CLI: #{cli}") && output.include?(DOTFILES), "missing tool diagnostic: #{output}")
    assert(output.scan("missing CLI:").length == 1, "absence affected other CLIs: #{output}")
    assert(snapshot(mechanism_home) == before, "missing-tool check changed HOME")

    shim_home = scratch.join("without-shim-#{shim}")
    link_shipped_skills(shim_home)
    shim_home.join(".agents/skills", shim, "SKILL.md").unlink
    preserved = snapshot(shim_home)
    output = invoke(scratch, shim_home, command: verify, overrides: { "PATH" => full_path }, success: false, exit_code: 1, read_only: true)
    assert(output.include?("missing skill shim: #{shim_home}/.agents/skills/#{shim}/SKILL.md (CLI #{cli})") && output.include?(DOTFILES),
           "missing shim diagnostic: #{output}")
    assert(snapshot(shim_home) == preserved, "missing-shim check repaired HOME")
  end
  failed_bin = scratch.join("failed-help")
  FileUtils.mkdir_p(failed_bin)
  failed_bin.join("gh-axi").write("#!/bin/sh\nexit 23\n")
  FileUtils.chmod(0o755, failed_bin.join("gh-axi"))
  output = invoke(scratch, mechanism_home, command: verify, overrides: { "PATH" => "#{failed_bin}:#{full_path}" }, success: false, exit_code: 1, read_only: true)
  assert(output.include?("CLI --help failed: gh-axi") && output.include?(DOTFILES), "failing help was accepted: #{output}")
  invoke(scratch, mechanism_home)
  installed = snapshot(mechanism_home)
  invoke(scratch, mechanism_home, "--check", overrides: { "PATH" => full_path }, exit_code: 0, read_only: true)
  output = invoke(scratch, mechanism_home, "--check", overrides: { "PATH" => "#{scratch}/without-gh-axi:/usr/bin:/bin" }, success: false, exit_code: 1, read_only: true)
  assert(output.include?("missing CLI: gh-axi"), "install --check omitted mechanism failure")
  assert(snapshot(mechanism_home) == installed, "install --check changed HOME")
  empty_home = scratch.join("missing-mechanisms")
  FileUtils.mkdir_p(empty_home)
  output = invoke(scratch, empty_home, command: verify, overrides: { "PATH" => "/usr/bin:/bin" }, success: false, exit_code: 1, read_only: true)
  MECHANISMS.each do |cli, shim|
    assert(output.include?("missing CLI: #{cli}") && output.include?("/.agents/skills/#{shim}/SKILL.md (CLI #{cli})"),
           "verification stopped before reporting every failure: #{output}")
  end
  invoke(scratch, empty_home, "--help", command: verify, overrides: { "PATH" => "/usr/bin:/bin" }, read_only: true)
  invoke(scratch, empty_home, "--unknown", command: verify, success: false, exit_code: 2, read_only: true)
  # Explicitly exercise stock macOS Bash, not just whichever bash PATH selects.
  invoke(scratch, mechanism_home, verify.to_s, command: "/bin/bash", read_only: true)
  invoke(scratch, mechanism_home, ROOT.join("install/skills").to_s, "--check", command: "/bin/bash", read_only: true)
  puts "PASS mechanisms: real tools/shims, missing PATH tools/shims, failed help, read-only install --check"

  ROOTS.each do |agent, relative|
    agent_home = scratch.join(agent)
    root = agent_home.join(relative)
    FileUtils.mkdir_p(root.join("unrelated-skill"))
    link_shipped_skills(agent_home)
    root.join("unrelated-skill/marker").write("keep skill\n")
    root.parent.join("settings.json").write("keep config\n")
    existing = snapshot(agent_home)
    before = existing.reject { |_, value| value[0] == "directory" }
    output = invoke(scratch, agent_home, "--agent", agent, "--check", success: false)
    assert(output.include?("#{agent}/#{SKILLS.first}: missing or foreign install"), "check omitted per-skill failure")
    invoke(scratch, agent_home, "--agent", agent)
    SKILLS.each do |name|
      target = root.join(name)
      assert(target.symlink? && target.realpath == ROOT.join("skills", name), "#{agent}/#{name} not installed")
    end
    unexpected = snapshot(agent_home).keys.reject do |path|
      existing.key?(path) || path == relative || relative.start_with?("#{path}/") ||
        SKILLS.any? { |name| path == "#{relative}/#{name}" } || path == "#{relative}/unrelated-skill"
    end
    assert(unexpected.empty?, "#{agent} wrote unexpected paths: #{unexpected}")
    installed = snapshot(agent_home)
    invoke(scratch, agent_home, "--agent", agent, "--check")
    invoke(scratch, agent_home, "--agent", "#{agent},#{agent}")
    assert(snapshot(agent_home) == installed, "#{agent} reinstall/check changed filesystem metadata or contents")
    invoke(scratch, agent_home, "--agent", agent, "--uninstall")
    SKILLS.each { |name| assert(!root.join(name).symlink? && !root.join(name).exist?, "#{agent} left #{name}") }
    assert(snapshot(agent_home).reject { |_, value| value[0] == "directory" } == before, "#{agent} changed unrelated files")
    invoke(scratch, agent_home, "--agent", agent, "--check", success: false)

    # A colliding file, directory, foreign link, and dangling link all survive
    # install, check, and uninstall, including links to a similarly named repo.
    collision = root.join(SKILLS.first)
    foreign = scratch.join("skills-foreign-#{agent}")
    FileUtils.mkdir_p(foreign)
    [:file, :directory, :link, :dangling].each do |kind|
      case kind
      when :file then collision.write("unrelated\n")
      when :directory then collision.mkdir
      when :link then File.symlink(foreign, collision)
      when :dangling then File.symlink(scratch.join("absent-#{agent}"), collision)
      end
      preserved = snapshot(agent_home)
      invoke(scratch, agent_home, "--agent", agent, success: false)
      invoke(scratch, agent_home, "--agent", agent, "--check", success: false)
      output = invoke(scratch, agent_home, "--agent", agent, "--uninstall")
      assert(output.include?("leaving unrelated path #{collision}"), "uninstall did not report foreign path")
      assert(snapshot(agent_home) == preserved, "#{agent} changed #{kind} collision")
      kind == :directory ? collision.rmdir : collision.unlink
    end
    puts "PASS #{agent}: install/check/reinstall/uninstall, preservation and collisions"
  end

  all_home = scratch.join("all")
  FileUtils.mkdir_p(all_home)
  link_shipped_skills(all_home)
  invoke(scratch, all_home)
  invoke(scratch, all_home, "--check", "--agent", "all")
  ROOTS.each_value do |relative|
    SKILLS.each { |name| assert(all_home.join(relative, name).symlink?, "default install missed #{relative}/#{name}") }
  end
  discovery = invoke(scratch, all_home, "--home", all_home.to_s, "--checklist", command: ROOT.join("scripts/test-discovery"))
  ROOTS.each_key { |agent| assert(discovery.include?("#{agent}:"), "discovery omitted #{agent}") }
  SKILLS.each { |name| assert(discovery.include?("skills/#{name}/SKILL.md"), "checklist omitted #{name}") }
  MECHANISMS.each do |cli, shim|
    assert(discovery.include?("Intent owner: `external:#{cli}`") && discovery.include?("Shipped owner skill: `#{shim}`"),
           "checklist omitted external owner #{cli}/#{shim}")
  end
  assert(discovery.include?("~/.agents/skills/lavish/SKILL.md (external, installed by dotfiles)"), "checklist invented a local lavish guide")
  null_owner_fixture = scratch.join("null-owner")
  FileUtils.mkdir_p(null_owner_fixture)
  %w[scripts skills install registry.yaml sources.yaml].each { |name| FileUtils.cp_r(ROOT.join(name), null_owner_fixture) }
  null_registry = null_owner_fixture.join("registry.yaml")
  null_registry.write(null_registry.read.sub('    owner: "external:tasks-axi"', "    owner:"))
  null_output = invoke(scratch, all_home, "--checklist", "--home", all_home.to_s,
                       command: null_owner_fixture.join("scripts/test-discovery"), success: false)
  assert(null_output.include?("owner"), "null-owner checklist lost all diagnostics: #{null_output}")
  assert(!null_output.include?("NoMethodError") && !null_output.include?("undefined method"), "null-owner checklist crashed: #{null_output}")
  block = "  - intent: browser-control\n    owner: \"external:chrome-devtools-axi\"\n    owner_skill: chrome-devtools-axi\n    guide: browser-control\n    positive:\n      - \"Open this page and retain a screenshot, console messages, and network evidence.\"\n      - \"Use the authorized browser session to fill this test form and inspect the result.\"\n    near_miss:\n      - \"Review the page's source code without opening a browser.\"\n    project_overrides: []\n"
  pristine = null_registry.read
  raise "fixture block missing" unless pristine.include?(block)
  shapes = {
    "string-entry" => pristine.sub(block, "  - broken-entry\n"),
    "empty-registry" => "",
    "positive-scalar" => pristine.sub("    positive:\n      - \"Open this page and retain a screenshot, console messages, and network evidence.\"\n", "    positive: broken\n"),
    "near-miss-scalar" => pristine.sub("    near_miss:\n      - \"Review the page's source code without opening a browser.\"\n", "    near_miss: broken\n")
  }
  shapes.each do |label, content|
    null_registry.write(content)
    shape_output = invoke(scratch, all_home, "--checklist", "--home", all_home.to_s,
                          command: null_owner_fixture.join("scripts/test-discovery"), success: false)
    assert(!shape_output.include?("NoMethodError") && !shape_output.include?("undefined method"), "#{label} checklist crashed: #{shape_output}")
    null_registry.write(pristine)
  end
  invoke(scratch, all_home, "--uninstall")
  output = invoke(scratch, all_home, "--home", all_home.to_s, command: ROOT.join("scripts/test-discovery"), success: false)
  assert(output.include?("0/#{SKILLS.length} links"), "discovery concealed missing links")
  invoke(scratch, all_home, "--agent", "pi,codex", "--agent", "opencode")
  assert(!all_home.join(ROOTS.fetch("claude-code"), SKILLS.first).exist?, "selection installed an unselected agent")
  invoke(scratch, all_home, "--uninstall")
  invoke(scratch, all_home, command: ROOT.join("install/pi"))
  assert(all_home.join(ROOTS.fetch("pi"), SKILLS.first).symlink?, "pi alias failed")
  assert(!all_home.join(ROOTS.fetch("codex"), SKILLS.first).exist?, "pi alias installed another agent")
  invoke(scratch, all_home, "--uninstall", command: ROOT.join("install/pi"))
  pi_root = all_home.join(ROOTS.fetch("pi"))
  relative_source = ROOT.join("skills", SKILLS.first).relative_path_from(pi_root)
  File.symlink(relative_source, pi_root.join(SKILLS.first))
  invoke(scratch, all_home, "--agent", "pi")
  invoke(scratch, all_home, "--agent", "pi", "--check")
  assert(pi_root.join(SKILLS.first).readlink == relative_source, "reinstall replaced a valid relative link")
  File.symlink(ROOT.join("skills/retired-test-skill"), pi_root.join("retired-test-skill"))
  invoke(scratch, all_home, "--agent", "pi", "--uninstall")
  assert(!pi_root.join("retired-test-skill").symlink?, "uninstall left an owned stale link")
  [%w[--agent unknown], %w[--agent pi,unknown], ["--agent", ""], %w[--agent pi,],
   %w[--agent], %w[--check --uninstall], %w[unexpected]].each do |args|
    before = snapshot(all_home)
    output = invoke(scratch, all_home, *args, success: false)
    assert(output.include?("Usage:"), "bad arguments did not print usage: #{args}")
    assert(snapshot(all_home) == before, "invalid arguments wrote files")
  end

  override_home = scratch.join("overrides")
  FileUtils.mkdir_p(override_home)
  link_shipped_skills(override_home)
  overrides = { "PI_CODING_AGENT_DIR" => override_home.join("pi-custom").to_s,
                "XDG_CONFIG_HOME" => override_home.join("xdg-custom").to_s,
                "CODEX_HOME" => override_home.join("codex-custom").to_s,
                "CLAUDE_CONFIG_DIR" => override_home.join("claude-custom").to_s }
  invoke(scratch, override_home, overrides: overrides)
  overrides.each do |key, path|
    expected = Pathname.new(path).join(key == "XDG_CONFIG_HOME" ? "opencode/skills" : "skills")
    SKILLS.each { |name| assert(expected.join(name).symlink?, "#{key} override ignored") }
  end
  invoke(scratch, override_home, "--check", overrides: overrides)
  invoke(scratch, override_home, "--uninstall", overrides: overrides)

  # Config symlinks must never redirect a write or deletion, even when all
  # destinations are inside the test tree. All-agent preflight is atomic.
  redirected_home = scratch.join("redirected")
  outside = scratch.join("unrelated-config")
  FileUtils.mkdir_p([redirected_home, outside])
  outside.join("marker").write("keep\n")
  File.symlink(outside, redirected_home.join(".claude"))
  before = snapshot(scratch)
  invoke(scratch, redirected_home, success: false)
  invoke(scratch, redirected_home, "--uninstall", success: false)
  assert(snapshot(scratch) == before, "installer followed a config symlink")

  blocked_home = scratch.join("blocked")
  collision = blocked_home.join(ROOTS.fetch("claude-code"), SKILLS.first)
  FileUtils.mkdir_p(collision.parent)
  collision.write("foreign file\n")
  before = snapshot(blocked_home)
  invoke(scratch, blocked_home, success: false)
  assert(snapshot(blocked_home) == before, "late-agent collision caused a partial all-agent install")

  # Claude Code loader visibility. sandbox-exec cannot apply a second,
  # different profile inside itself, so probing runs directly here; each probe
  # sandboxes its own agent process against the fixture tree in scratch.
  load ROOT.join("scripts/test-discovery").to_s
  skills_paths = AgentSkills.skills
  probe_scratch = scratch.join("claude-probe")
  probe_project = probe_scratch.join("project")
  FileUtils.mkdir_p([probe_scratch.join("tmp"), probe_project.join(".git")])
  probe_env = lambda do |home|
    { "PATH" => ENV.fetch("PATH"), "HOME" => home.to_s, "TMPDIR" => probe_scratch.join("tmp").to_s,
      "XDG_CONFIG_HOME" => home.join(".config").to_s, "XDG_DATA_HOME" => home.join(".local/share").to_s,
      "XDG_CACHE_HOME" => home.join(".cache").to_s, "XDG_STATE_HOME" => home.join(".local/state").to_s }
  end

  if File.executable?("/usr/bin/sandbox-exec")
    empty_home = scratch.join("claude-empty-home")
    FileUtils.mkdir_p(empty_home)
    fake_bin = probe_scratch.join("bin")
    FileUtils.mkdir_p(fake_bin)
    fake_claude = fake_bin.join("claude")
    fake_claude.write("#!/bin/sh\nexit 1\n")
    FileUtils.chmod(0o755, fake_claude)
    unparseable = native_probe("claude-code", probe_env.call(empty_home).merge("PATH" => "#{fake_bin}:#{ENV.fetch('PATH')}"),
                               probe_scratch, probe_project, skills_paths)
    assert(unparseable.start_with?("loader not verified:"), "unparseable debug log reported loader visibility: #{unparseable}")

    if executable("claude", probe_env.call(empty_home))
      claude_home = scratch.join("claude-home")
      FileUtils.mkdir_p(claude_home)
      invoke(scratch, claude_home, "--agent", "claude-code")
      passed = native_probe("claude-code", probe_env.call(claude_home), probe_scratch, probe_project, skills_paths)
      assert(passed == "PASS: #{SKILLS.length} skills seen via claude --debug-file skill-loading log; network denied, credentials absent",
             "claude-code loader probe reported #{passed}")

      zero = nil
      begin
        native_probe("claude-code", probe_env.call(empty_home), probe_scratch, probe_project, skills_paths)
      rescue RuntimeError => e
        zero = e.message
      end
      assert(zero.to_s.include?("saw 0 of #{SKILLS.length}"), "empty fixture HOME did not report zero loaded skills: #{zero}")

      discovery_tmp = scratch.join("discovery-full")
      FileUtils.mkdir_p(discovery_tmp)
      output, status = Open3.capture2e({ "PATH" => ENV.fetch("PATH"), "TMPDIR" => discovery_tmp.to_s },
                                       ROOT.join("scripts/test-discovery").to_s,
                                       chdir: discovery_tmp.to_s, unsetenv_others: true)
      assert(status.success?, "full discovery report failed:\n#{output}")
      ROOTS.each_key { |agent| assert(output.include?("\n#{agent}:\n"), "full discovery omitted #{agent}") }
      assert(output.include?("Agent loader: PASS: #{SKILLS.length} skills seen via claude --debug-file"),
             "full discovery did not report claude-code loader visibility:\n#{output}")
      assert(Dir.glob(discovery_tmp.join("em-skills-discovery-*")).empty?, "full discovery left its fixture behind")
      puts "PASS claude-code: loader visibility, empty-HOME zero case, unparseable fallback"
    else
      puts "SKIP claude-code loader probes: claude is not installed"
    end
  else
    puts "SKIP claude-code loader probes: OS sandbox unavailable"
  end

  puts "tooling tests passed for #{SKILLS.length} skills across #{ROOTS.length} agents (temporary HOME trees only)"
end
