interface Notification {
  ID: string;
  Type: 'Event' | 'Result' | 'Placement';
  Message: string;
  Timestamp: string; // ISO 8601 or YYYY-MM-DD HH:mm:ss
  isRead: boolean;
}

interface ScoredNotification {
  notification: Notification;
  score: number;
}

const weightMap: Record<Notification['Type'], number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

function parseTimestamp(timestamp: string): Date {
  const normalized = timestamp.replace(' ', 'T');
  return new Date(normalized);
}

function hoursSince(timestamp: string, now = new Date()): number {
  const createdAt = parseTimestamp(timestamp);
  const diffMs = now.getTime() - createdAt.getTime();
  return Math.max(diffMs / (1000 * 60 * 60), 0);
}

function computeScore(notification: Notification, now = new Date()): number {
  const weight = weightMap[notification.Type];
  const hours = hoursSince(notification.Timestamp, now);
  const recencyFactor = 1 / (1 + hours);
  return weight * recencyFactor;
}

class MinHeap {
  private heap: ScoredNotification[] = [];

  constructor(private capacity: number) {}

  private swap(i: number, j: number): void {
    const tmp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = tmp;
  }

  private parent(index: number): number {
    return Math.floor((index - 1) / 2);
  }

  private leftChild(index: number): number {
    return 2 * index + 1;
  }

  private rightChild(index: number): number {
    return 2 * index + 2;
  }

  private heapifyUp(index: number): void {
    while (index > 0) {
      const parentIndex = this.parent(index);
      if (this.heap[parentIndex].score <= this.heap[index].score) break;
      this.swap(parentIndex, index);
      index = parentIndex;
    }
  }

  private heapifyDown(index: number): void {
    const size = this.heap.length;
    while (this.leftChild(index) < size) {
      let smallest = this.leftChild(index);
      const right = this.rightChild(index);
      if (right < size && this.heap[right].score < this.heap[smallest].score) {
        smallest = right;
      }
      if (this.heap[index].score <= this.heap[smallest].score) break;
      this.swap(index, smallest);
      index = smallest;
    }
  }

  public peek(): ScoredNotification | undefined {
    return this.heap[0];
  }

  public size(): number {
    return this.heap.length;
  }

  public add(item: ScoredNotification): void {
    if (this.heap.length < this.capacity) {
      this.heap.push(item);
      this.heapifyUp(this.heap.length - 1);
      return;
    }

    const top = this.peek();
    if (top && item.score > top.score) {
      this.heap[0] = item;
      this.heapifyDown(0);
    }
  }

  public toSortedArray(): ScoredNotification[] {
    return [...this.heap].sort((a, b) => b.score - a.score);
  }
}

class PriorityInbox {
  private heap: MinHeap;

  constructor(private capacity = 10) {
    this.heap = new MinHeap(capacity);
  }

  public process(notification: Notification): void {
    if (notification.isRead) {
      return;
    }
    const score = computeScore(notification);
    this.heap.add({ notification, score });
  }

  public getTop(): ScoredNotification[] {
    return this.heap.toSortedArray();
  }
}

const sampleNotifications: Notification[] = [
  { ID: '1', Type: 'Event', Message: 'Orientation week starts tomorrow', Timestamp: '2026-06-03 09:00:00', isRead: false },
  { ID: '2', Type: 'Result', Message: 'Midterm scores released', Timestamp: '2026-06-02 16:30:00', isRead: false },
  { ID: '3', Type: 'Placement', Message: 'Campus hiring drive announced', Timestamp: '2026-06-01 12:00:00', isRead: false },
  { ID: '4', Type: 'Event', Message: 'Guest lecture on AI', Timestamp: '2026-05-31 14:00:00', isRead: true },
  { ID: '5', Type: 'Placement', Message: 'Internship application deadline', Timestamp: '2026-06-03 08:00:00', isRead: false },
  { ID: '6', Type: 'Result', Message: 'Lab assessment posted', Timestamp: '2026-06-02 11:00:00', isRead: true },
  { ID: '7', Type: 'Event', Message: 'Sports meet registration', Timestamp: '2026-05-30 09:00:00', isRead: false },
  { ID: '8', Type: 'Placement', Message: 'Technical interview prep session', Timestamp: '2026-06-02 19:00:00', isRead: false },
  { ID: '9', Type: 'Result', Message: 'Project evaluation date changed', Timestamp: '2026-06-01 10:00:00', isRead: false },
  { ID: '10', Type: 'Event', Message: 'Library holiday notice', Timestamp: '2026-05-29 15:00:00', isRead: true },
  { ID: '11', Type: 'Placement', Message: 'Final round shortlisting', Timestamp: '2026-06-03 07:00:00', isRead: false },
  { ID: '12', Type: 'Result', Message: 'Quiz 4 marks published', Timestamp: '2026-06-03 06:00:00', isRead: false },
  { ID: '13', Type: 'Event', Message: 'Club fair this weekend', Timestamp: '2026-06-02 09:30:00', isRead: false },
  { ID: '14', Type: 'Placement', Message: 'Salary expectation workshop', Timestamp: '2026-05-28 17:00:00', isRead: true },
  { ID: '15', Type: 'Result', Message: 'Attendance report available', Timestamp: '2026-06-01 08:00:00', isRead: false },
  { ID: '16', Type: 'Placement', Message: 'Company info session today', Timestamp: '2026-06-03 10:30:00', isRead: false },
  { ID: '17', Type: 'Event', Message: 'Coding contest registration ends', Timestamp: '2026-06-02 22:00:00', isRead: false },
  { ID: '18', Type: 'Result', Message: 'Semester evaluation reminder', Timestamp: '2026-05-31 18:00:00', isRead: false },
  { ID: '19', Type: 'Placement', Message: 'Resume review booth open now', Timestamp: '2026-06-03 13:00:00', isRead: false },
  { ID: '20', Type: 'Event', Message: 'Alumni networking event', Timestamp: '2026-05-27 12:00:00', isRead: false },
];

const inbox = new PriorityInbox(10);

console.log('Processing sample notifications...');
for (const notification of sampleNotifications) {
  inbox.process(notification);
}

console.log('\nTop 10 unread notifications by priority score:');
for (const item of inbox.getTop()) {
  console.log(`- ${item.notification.Type} | ${item.notification.Message} | Score: ${item.score.toFixed(4)} | Timestamp: ${item.notification.Timestamp}`);
}

console.log('\nStreaming additional notifications in real time...');

const streamNotifications: Notification[] = [
  { ID: '21', Type: 'Placement', Message: 'Virtual hiring event starts now', Timestamp: '2026-06-03 14:30:00', isRead: false },
  { ID: '22', Type: 'Result', Message: 'Final exam grade release', Timestamp: '2026-06-03 14:45:00', isRead: false },
  { ID: '23', Type: 'Event', Message: 'Career fair kickoff', Timestamp: '2026-06-03 14:55:00', isRead: false },
];

for (const notification of streamNotifications) {
  inbox.process(notification);
}

console.log('\nUpdated top 10 after streaming:');
for (const item of inbox.getTop()) {
  console.log(`- ${item.notification.Type} | ${item.notification.Message} | Score: ${item.score.toFixed(4)} | Timestamp: ${item.notification.Timestamp}`);
}
