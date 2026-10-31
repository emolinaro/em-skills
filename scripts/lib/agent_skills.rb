# Path and link contracts for the offline discovery report and tooling tests.
# install/skills implements the same contracts in Bash; keep the two in agreement.
require "pathname"

module AgentSkills
  AGENTS = %w[pi opencode codex claude-code].freeze
  ROOT = Pathname.new(__dir__).join("../..").realpath
  SOURCE = ROOT.join("skills")

  def self.absolute(value, label, home = nil)
    value = value.sub(/\A~(?=\/|\z)/, home.to_s) if home
    path = Pathname.new(value)
    raise ArgumentError, "#{label} must be an absolute path" unless path.absolute?

    path.cleanpath
  end

  def self.user_roots(env = ENV)
    home = absolute(env.fetch("HOME"), "HOME")
    # Resolve only the home itself (e.g. macOS /var -> /private/var). Config
    # components below it must not redirect our writes through foreign links.
    home = home.realpath if home.directory?
    configured = lambda do |key, fallback|
      value = env[key]
      value.nil? || value.empty? ? fallback : absolute(value, key, home)
    end
    {
      "pi" => configured.call("PI_CODING_AGENT_DIR", home.join(".pi/agent")).join("skills"),
      "opencode" => configured.call("XDG_CONFIG_HOME", home.join(".config")).join("opencode/skills"),
      "codex" => configured.call("CODEX_HOME", home.join(".codex")).join("skills"),
      "claude-code" => configured.call("CLAUDE_CONFIG_DIR", home.join(".claude")).join("skills")
    }
  end

  def self.project_roots(project)
    project = absolute(project.to_s, "project")
    {
      "pi" => [project.join(".pi/skills"), project.join(".agents/skills")],
      "opencode" => %w[.opencode/skills .agents/skills .claude/skills].map { |dir| project.join(dir) },
      "codex" => [project.join(".agents/skills")],
      "claude-code" => [project.join(".claude/skills")]
    }
  end

  def self.skills
    SOURCE.children.select { |path| path.directory? && path.join("SKILL.md").file? }.sort
  end

  def self.validate_root!(root)
    root.ascend do |component|
      raise ArgumentError, "refusing symlinked config component #{component}" if component.symlink?
      if component.exist? && !component.directory?
        raise ArgumentError, "config component is not a directory: #{component}"
      end
    end
  end

  def self.correct_link?(target, source)
    target.symlink? && target.realpath == source.realpath && target.join("SKILL.md").file?
  rescue Errno::ENOENT, Errno::ELOOP, Errno::ENOTDIR
    false
  end

  def self.owned_link?(target)
    return false unless target.symlink?

    # realdirpath resolves existing ancestors but also permits a removed final
    # directory, so uninstall can clean a stale link left by a retired skill.
    resolved = target.dirname.join(target.readlink).realdirpath
    resolved.to_s.start_with?("#{SOURCE.realpath}/")
  rescue Errno::ENOENT, Errno::ELOOP, Errno::ENOTDIR
    false
  end
end
