/* The lyric clock is playback time + user offset; seeks apply the inverse. */
(() => {
  const F = Folia;
  class LyricsRuntime {
    constructor(timeline) { this.timeline = timeline; this.lastStableIndex = -1; this.revision = -1; }
    get(time) {
      const lines = this.timeline.lines;
      let lo = 0, hi = lines.length - 1, index = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (lines[mid].start <= time) { index = mid; lo = mid + 1; } else hi = mid - 1;
      }
      const candidate = lines[index];
      const staticOnly = !!lines.length && lines.every(line => line.static);
      const activeLine = !staticOnly && candidate && time < candidate.end ? candidate : null;
      const activeLineIndex = activeLine ? index : -1;
      const recentCompletedLine = !activeLine && !staticOnly && candidate && time >= candidate.end ? candidate : null;
      if (this.revision !== this.timeline.revision || index < 0) { this.lastStableIndex = -1; this.revision = this.timeline.revision; }
      const recentCompletedLineIndex = recentCompletedLine ? index : -1, upcomingLineIndex = index + 1 < lines.length ? index + 1 : -1;
      const visualLineIndex = staticOnly ? -1 : activeLine ? index : recentCompletedLine ? index : upcomingLineIndex >= 0 ? upcomingLineIndex - 1 : this.lastStableIndex;
      if (visualLineIndex >= 0) this.lastStableIndex = visualLineIndex;
      const hints = candidate && F.renderHints(candidate);
      const renderLine = !staticOnly && candidate && time < (hints?.renderEndTime ?? candidate.end) ? candidate : null;
      const nextLines = activeLine ? lines.slice(index + 1, index + 3) : [];
      return { time, activeLine, activeLineIndex, recentCompletedLine, recentCompletedLineIndex, visualLineIndex, renderLine,
        visualProgress: candidate ? F.clamp((time - candidate.start) / Math.max(.001, candidate.end - candidate.start)) : 0,
        upcomingLine: lines[index + 1] || null, upcomingLineIndex, nextLines, staticOnly,
        progress: activeLine ? F.clamp((time - activeLine.start) / Math.max(.001, activeLine.end - activeLine.start)) : 0 };
    }
  }
  F.LyricsRuntime = LyricsRuntime;
  F.playback = {
    lyricTime(time) { return time + (F.playerUI?.value.lyricOffset || 0); },
    playbackTime(time) { return Math.max(0, time - (F.playerUI?.value.lyricOffset || 0)); },
    seekToLyricTime(time) {
      if (!Number.isFinite(time) || !Number.isFinite(audio.duration)) return;
      audio.currentTime = Math.min(audio.duration, this.playbackTime(time));
      F.runtime?.ui.cancelSeek();
      if (typeof updateMediaSessionPosition === 'function') updateMediaSessionPosition();
    }
  };
})();
