const queryInput = $('#query')
window.songCatalog = {}
const loading = new Map()

function updateSearchLanguage() {
  queryInput.placeholder = simplified ? '歌名、作者、歌词' : '歌名、作者、歌詞'
  queryInput.setAttribute('aria-label', queryInput.placeholder)
  $('#search button').textContent = simplified ? '搜索' : '搜尋'
}

// Load only on the first search. Script tags also work when opened from disk.
function loadCatalog(code) {
  if (!loading.has(code)) {
    const task = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'script/catalog-' + code + '.js'
      script.onload = () => window.songCatalog[code] ? resolve() : reject()
      script.onerror = reject
      document.head.append(script)
    })
    loading.set(code, task.catch(error => {
      loading.delete(code)
      throw error
    }))
  }
  return loading.get(code)
}

function artistKey(name) {
  return name.normalize('NFKC').toLowerCase().replace(/\s+/gu, '')
}

const artistAliases = new Map()
for (const names of [
  ['王菲', '王靖雯', 'Faye Wong', 'Shirley Wong'],
  ['陳奕迅', '陈奕迅', 'Eason Chan'],
  ['楊千嬅', '杨千嬅', 'Miriam Yeung'],
  ['張國榮', '张国荣', 'Leslie Cheung'],
  ['張學友', '张学友', 'Jacky Cheung'],
  ['劉德華', '刘德华', 'Andy Lau'],
  ['梅艷芳', '梅艳芳', 'Anita Mui'],
  ['容祖兒', '容祖儿', 'Joey Yung'],
  ['鄭秀文', '郑秀文', 'Sammi Cheng'],
  ['林峯', '林峰', 'Raymond Lam'],
  ['謝霆鋒', '谢霆锋', 'Nicholas Tse'],
  ['黎明', 'Leon Lai'],
  ['郭富城', 'Aaron Kwok'],
  ['陳慧琳', '陈慧琳', 'Kelly Chen'],
  ['莫文蔚', 'Karen Mok'],
  ['林憶蓮', '林忆莲', 'Sandy Lam']
]) {
  const keys = new Set(names.map(artistKey))
  for (const key of keys) artistAliases.set(key, keys)
}

function matchRank(song, query, artistQuery, aliases) {
  const title = song.title.toLowerCase()
  if (title === query) return 0
  if (title.includes(query)) return 1
  const artist = artistKey(song.artist)
  if (artistQuery && artist.includes(artistQuery)) return 2
  if (aliases && artist.split(/[、,;&／/＋+]/u).some(name => aliases.has(name))) return 2
  if ([song.lyricist, song.composer].some(name => name?.toLowerCase().includes(query))) return 2
  return song.lyrics?.toLowerCase().includes(query) ? 3 : Infinity
}

function findSongs(query) {
  const {tc, sc} = window.songCatalog
  const artistQuery = artistKey(query)
  const aliases = artistAliases.get(artistQuery)
  const rankSong = song => matchRank(song, query, artistQuery, aliases)
  const alternate = new Map((simplified ? tc : sc).map(song => [song.id, song]))
  const results = []
  for (const song of simplified ? sc : tc) {
    const other = alternate.get(song.id)
    const rank = Math.min(rankSong(song), other ? rankSong(other) : Infinity)
    if (Number.isFinite(rank)) results.push({song, rank})
  }
  return results.sort((a,b) => a.rank - b.rank)
}

function showSong(song, trigger) {
  const previous = [...panel.childNodes]
  const list = panel.querySelector('.song-list')
  const offset = list.scrollTop
  panel.replaceChildren()
  const back = add('button', simplified ? '← 返回搜索结果' : '← 返回搜尋結果')
  back.className = 'back'
  back.onclick = () => {
    panel.replaceChildren(...previous)
    list.scrollTop = offset
    trigger.focus({preventScroll:true})
  }
  const missing = simplified ? '未收录' : '未收錄'
  add('h2', song.title)
  add('p', song.artist)
  add('p', (simplified ? '作词／' : '作詞／') + song.lyricist +
    '　作曲／' + (song.composer || missing) +
    (simplified ? '　语种／' : '　語種／') + (song.language || missing))
  const text = add('div', song.lyrics || (simplified ? '歌词未收录' : '歌詞未收錄'))
  text.className = 'song-list full-text'
  text.tabIndex = 0
  modal.scrollTop = 0
  back.focus()
}

function showResults(query, results) {
  panel.replaceChildren()
  add('h2', simplified ? '搜索结果' : '搜尋結果')
  add('small', '「' + query + '」 · ' + results.length + ' 首歌')
  if (!results.length) {
    add('p', simplified ? '请试试其他歌名、人名或歌词片段。' : '請試試其他歌名、人名或歌詞片段。')
    return
  }
  const list = add('div', '')
  list.className = 'song-list'
  let index = 0
  function appendPage() {
    for (const {song} of results.slice(index, index + 50)) {
      const row = add('button', '《' + song.title + '》 ' + song.artist, list)
      row.className = 'result'
      add('small', (simplified ? '作词／' : '作詞／') + song.lyricist +
        (song.composer ? '　作曲／' + song.composer : ''), row)
      row.onclick = () => showSong(song, row)
    }
    index += 50
    if (index < results.length) {
      const more = add('button', simplified ? '查看更多' : '查看更多', list)
      more.className = 'result'
      more.onclick = () => {
        more.remove()
        appendPage()
      }
    }
  }
  appendPage()
}

$('#search').onsubmit = async event => {
  event.preventDefault()
  const query = queryInput.value.trim()
  if (!query) return queryInput.focus()
  const status = document.createElement('p')
  status.textContent = simplified ? '正在搜索…' : '正在搜尋…'
  panel.replaceChildren(status)
  modal.showModal()
  try {
    await Promise.all([loadCatalog('tc'), loadCatalog('sc')])
    if (modal.open && status.isConnected) showResults(query, findSongs(query.toLowerCase()))
  } catch {
    status.textContent = simplified ? '曲库加载失败，请重新搜索。' : '曲庫載入失敗，請重新搜尋。'
  }
}
