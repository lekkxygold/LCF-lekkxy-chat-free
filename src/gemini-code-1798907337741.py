with open('App (15).jsx', 'r', encoding='utf-8', errors='replace') as f:
    src = f.read()

# 1. Remove unused usingOriginalUrl state & setter in ReelSlide
src = src.replace("  const [usingOriginalUrl, setUsingOriginalUrl] = useState(false);\n", "")
src = src.replace("    setUsingOriginalUrl(false);\n", "")
src = src.replace("    setUsingOriginalUrl(false);\n", "")

# 2. Store onIncoming in a ref inside VoiceCalling to avoid stale closure
old_voice_refs = """  const seenSignalIdsRef = useRef(new Set());
  const processingAnswersRef = useRef(new Set());

  useEffect(() => {
    profilesByIdRef.current = profilesById;
  }, [profilesById]);"""

new_voice_refs = """  const seenSignalIdsRef = useRef(new Set());
  const processingAnswersRef = useRef(new Set());
  const onIncomingRef = useRef(onIncoming);

  useEffect(() => {
    profilesByIdRef.current = profilesById;
  }, [profilesById]);

  useEffect(() => {
    onIncomingRef.current = onIncoming;
  }, [onIncoming]);"""

assert old_voice_refs in src, "old_voice_refs not found"
src = src.replace(old_voice_refs, new_voice_refs, 1)
src = src.replace("onIncoming?.(signal.sender_id);", "onIncomingRef.current?.(signal.sender_id);", 1)

# 3. Compute selectedGroupMembers safely inside handleSendGroupMessage (avoids TDZ hazard)
old_send_group = """    for (const member of selectedGroupMembers) {
      if (member.user_id !== sessionUser.id) {
        await notifyUserAndLekkxygold(
          member.user_id,
          'group',
          `${myDisplayName} sent a message in ${selectedGroup?.name || 'your group'}.`,
          false,
          selectedGroupId
        );
      }
    }"""

new_send_group = """    const currentGroupMembers = groupMembersRef.current.filter(
      (member) => member.group_id === selectedGroupId
    );
    for (const member of currentGroupMembers) {
      if (member.user_id !== sessionUser.id) {
        await notifyUserAndLekkxygold(
          member.user_id,
          'group',
          `${myDisplayName} sent a message in ${selectedGroup?.name || 'your group'}.`,
          false,
          selectedGroupId
        );
      }
    }"""

assert old_send_group in src, "old_send_group not found"
src = src.replace(old_send_group, new_send_group, 1)

out_name = 'App.jsx'
with open(out_name, 'w', encoding='utf-8') as f:
    f.write(src)

print("Wrote", out_name, "lines:", len(src.splitlines()))
print("Parens diff:", src.count('(') - src.count(')'))
print("Braces diff:", src.count('{') - src.count('}'))
print("Brackets diff:", src.count('[') - src.count(']'))