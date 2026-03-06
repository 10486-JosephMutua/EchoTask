import TaskCard from './TaskCard'

const COLUMNS = [
  { key: 'work', label: 'Work Tasks', color: 'work', bg: 'workLight' },
  { key: 'delegated', label: 'Delegated', color: 'delegated', bg: 'delegatedLight' },
  { key: 'personal', label: 'Personal', color: 'personal', bg: 'personalLight' },
]

export default function KanbanBoard({ tasks }) {
  const grouped = {
    work: tasks.filter(t => t.category === 'work'),
    delegated: tasks.filter(t => t.category === 'delegated'),
    personal: tasks.filter(t => t.category === 'personal'),
  }

  const colorMap = {
    work: '#1A3A5C',
    delegated: '#5C1A3A',
    personal: '#1A5C2E',
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {COLUMNS.map(col => (
        <div key={col.key} className="flex flex-col">
          {/* Column header */}
          <div
            className="flex items-center justify-between px-4 py-3 mb-3"
            style={{ backgroundColor: colorMap[col.key] }}
          >
            <h2 className="font-display font-bold text-paper text-sm uppercase tracking-wider">
              {col.label}
            </h2>
            <span className="bg-paper/20 text-paper text-xs font-mono px-2 py-0.5 rounded-full">
              {grouped[col.key].length}
            </span>
          </div>

          {/* Cards */}
          <div className="flex flex-col gap-3 flex-1">
            {grouped[col.key].length === 0 ? (
              <div className="border border-dashed border-ink/10 p-6 flex items-center justify-center">
                <p className="text-muted text-xs font-body text-center">No tasks in this category</p>
              </div>
            ) : (
              grouped[col.key].map(task => (
                <TaskCard key={task.id} task={task} />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
