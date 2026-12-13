import { useState } from 'react'
import {
  FolderIcon,
  LibraryIcon,
  MoreHorizontalIcon,
  SearchIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const icon = { strokeWidth: 1.5 }

const tokens = [
  ['background', 'oklch(1 0 0)', 'oklch(0.145 0 0)'],
  ['foreground', 'oklch(0.145 0 0)', 'oklch(0.985 0 0)'],
  ['card', 'oklch(1 0 0)', 'oklch(0.205 0 0)'],
  ['card-foreground', 'oklch(0.145 0 0)', 'oklch(0.985 0 0)'],
  ['popover', 'oklch(1 0 0)', 'oklch(0.205 0 0)'],
  ['popover-foreground', 'oklch(0.145 0 0)', 'oklch(0.985 0 0)'],
  ['primary', 'oklch(0.205 0 0)', 'oklch(0.922 0 0)'],
  ['primary-foreground', 'oklch(0.985 0 0)', 'oklch(0.205 0 0)'],
  ['secondary', 'oklch(0.97 0 0)', 'oklch(0.269 0 0)'],
  ['secondary-foreground', 'oklch(0.205 0 0)', 'oklch(0.985 0 0)'],
  ['muted', 'oklch(0.97 0 0)', 'oklch(0.269 0 0)'],
  ['muted-foreground', 'oklch(0.556 0 0)', 'oklch(0.708 0 0)'],
  ['accent', 'oklch(0.97 0 0)', 'oklch(0.269 0 0)'],
  ['accent-foreground', 'oklch(0.205 0 0)', 'oklch(0.985 0 0)'],
  ['border', 'oklch(0.922 0 0)', 'oklch(1 0 0 / 10%)'],
  ['input', 'oklch(0.922 0 0)', 'oklch(1 0 0 / 15%)'],
  ['ring', 'oklch(0.708 0 0)', 'oklch(0.556 0 0)'],
  ['sidebar', 'oklch(0.985 0 0)', 'oklch(0.205 0 0)'],
  ['sidebar-foreground', 'oklch(0.145 0 0)', 'oklch(0.985 0 0)'],
  ['sidebar-primary', 'oklch(0.205 0 0)', 'oklch(0.922 0 0)'],
  ['sidebar-primary-foreground', 'oklch(0.985 0 0)', 'oklch(0.205 0 0)'],
  ['sidebar-accent', 'oklch(0.97 0 0)', 'oklch(0.269 0 0)'],
  ['sidebar-accent-foreground', 'oklch(0.205 0 0)', 'oklch(0.985 0 0)'],
  ['sidebar-border', 'oklch(0.922 0 0)', 'oklch(1 0 0 / 10%)'],
  ['sidebar-ring', 'oklch(0.708 0 0)', 'oklch(0.556 0 0)'],
] as const

const conversations = [
  {
    title: '阅读区怎么排',
    preview: '标题在上，提问和回答纵向往下读。',
    time: '14:06',
    selected: true,
  },
  {
    title: '本机来源目录',
    preview: '只扫描已开启的目录，不改已入库的记录。',
    time: '11:20',
    selected: false,
  },
  {
    title: 'Cmd-K 搜会话',
    preview: '快捷键回到资料库搜索，不离开本机。',
    time: '09:02',
    selected: false,
  },
]

function swatchClass(name: string) {
  return {
    background: 'bg-background',
    foreground: 'bg-foreground',
    card: 'bg-card',
    'card-foreground': 'bg-card-foreground',
    popover: 'bg-popover',
    'popover-foreground': 'bg-popover-foreground',
    primary: 'bg-primary',
    'primary-foreground': 'bg-primary-foreground',
    secondary: 'bg-secondary',
    'secondary-foreground': 'bg-secondary-foreground',
    muted: 'bg-muted',
    'muted-foreground': 'bg-muted-foreground',
    accent: 'bg-accent',
    'accent-foreground': 'bg-accent-foreground',
    border: 'bg-border',
    input: 'bg-input',
    ring: 'bg-ring',
    sidebar: 'bg-sidebar',
    'sidebar-foreground': 'bg-sidebar-foreground',
    'sidebar-primary': 'bg-sidebar-primary',
    'sidebar-primary-foreground': 'bg-sidebar-primary-foreground',
    'sidebar-accent': 'bg-sidebar-accent',
    'sidebar-accent-foreground': 'bg-sidebar-accent-foreground',
    'sidebar-border': 'bg-sidebar-border',
    'sidebar-ring': 'bg-sidebar-ring',
  }[name]
}

export default function App() {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains('dark'),
  )
  const [commandOpen, setCommandOpen] = useState(false)

  function setTheme(next: boolean) {
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    document.documentElement.style.colorScheme = next ? 'dark' : 'light'
  }

  return (
    <div className="min-h-svh bg-sidebar text-foreground">
      <header className="flex items-center justify-between gap-4 px-8 py-5">
        <div>
          <p className="text-xs text-muted-foreground">logone · 工作台色板</p>
          <h1 className="text-xl font-medium tracking-tight">黑白灰样本</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={dark ? 'outline' : 'default'}
            onClick={() => setTheme(false)}
          >
            浅色
          </Button>
          <Button
            variant={dark ? 'default' : 'outline'}
            onClick={() => setTheme(true)}
          >
            深色
          </Button>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-8 pb-16">
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">语义色</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {tokens.map(([name, light, night]) => (
              <div key={name} className="flex items-center gap-3 rounded-lg bg-background px-2 py-2">
                <span
                  className={`size-9 shrink-0 rounded-md ring-1 ring-foreground/10 ${swatchClass(name)}`}
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm">{name}</span>
                  <span className="block truncate font-mono text-[11px] text-muted-foreground">
                    {dark ? night : light}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-8 rounded-xl bg-background p-5 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">字号</h2>
            <p className="text-xs text-muted-foreground">12px · 标签、时间、次要说明</p>
            <p className="text-sm">14px · 侧栏、列表、按钮</p>
            <p className="text-base">16px · 阅读正文</p>
            <p className="text-xl font-medium">20px · 会话标题</p>
            <p className="text-sm text-muted-foreground">
              系统无衬线。不另加展示字体。
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">圆角与间距</h2>
            <p className="font-mono text-xs text-muted-foreground">--radius 0.625rem</p>
            <div className="flex items-end gap-3">
              <span className="size-10 rounded-sm bg-muted" title="sm" />
              <span className="size-10 rounded-md bg-muted" title="md" />
              <span className="size-10 rounded-lg bg-primary" title="lg" />
              <span className="size-10 rounded-xl bg-muted" title="xl" />
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {[4, 8, 12, 16, 24, 32].map((n) => (
                <span key={n} className="flex flex-col items-center gap-1">
                  <span className="bg-foreground" style={{ width: n, height: 8 }} />
                  {n}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-xl bg-background p-5">
          <h2 className="text-sm font-medium">按钮、输入、徽章、标签页</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Button>主要</Button>
            <Button variant="secondary">次要</Button>
            <Button variant="ghost">幽灵</Button>
            <Button variant="outline">线框</Button>
          </div>
          <Input className="max-w-sm shadow-none" placeholder="搜索标题、正文或代码" />
          <div className="flex flex-wrap items-center gap-2">
            <Badge>本机</Badge>
            <Badge variant="secondary">12 条</Badge>
            <Badge variant="outline">Cursor</Badge>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="同步说明">
                  <SearchIcon {...icon} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>在资料库里搜索</TooltipContent>
            </Tooltip>
          </div>
          <Tabs defaultValue="library">
            <TabsList>
              <TabsTrigger value="library">资料库</TabsTrigger>
              <TabsTrigger value="sources">来源</TabsTrigger>
              <TabsTrigger value="settings">设置</TabsTrigger>
            </TabsList>
            <TabsContent value="library" className="text-sm text-muted-foreground">
              资料架、会话列表、阅读区、提问提纲。
            </TabsContent>
            <TabsContent value="sources" className="text-sm text-muted-foreground">
              来源与同步。
            </TabsContent>
            <TabsContent value="settings" className="text-sm text-muted-foreground">
              外观跟随系统，或固定浅色 / 深色。
            </TabsContent>
          </Tabs>
        </section>

        <section className="flex flex-wrap items-start gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                会话操作
                <MoreHorizontalIcon {...icon} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem>复制为 Prompt</DropdownMenuItem>
              <DropdownMenuItem>复制 Markdown</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>复制来源路径</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">打开对话框</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>关于 logone</DialogTitle>
                <DialogDescription>
                  本机 AI 会话资料库。对话框只用中性表面，没有品牌色。
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button>完成</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button variant="outline" onClick={() => setCommandOpen(true)}>
            <SearchIcon {...icon} />
            搜索
            <span className="text-xs text-muted-foreground">⌘K</span>
          </Button>
          <CommandDialog
            open={commandOpen}
            onOpenChange={setCommandOpen}
            title="搜索会话"
            description="按标题或正文查找本机会话"
          >
            <CommandInput placeholder="搜索会话" />
            <CommandList>
              <CommandEmpty>没有匹配的会话</CommandEmpty>
              <CommandGroup heading="会话">
                <CommandItem>阅读区怎么排</CommandItem>
                <CommandItem>本机来源目录</CommandItem>
              </CommandGroup>
            </CommandList>
          </CommandDialog>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">资料架 / 列表 / 阅读 / 提纲</h2>
          <SidebarProvider className="h-[24rem] min-h-0! overflow-hidden rounded-xl bg-sidebar">
            <Sidebar collapsible="none" className="border-r border-sidebar-border">
              <SidebarHeader className="flex-row items-center gap-2 px-3 py-3">
                <SidebarTrigger className="size-7" />
                <span className="text-sm font-medium">logone</span>
              </SidebarHeader>
              <SidebarContent>
                <SidebarGroup>
                  <SidebarGroupLabel>资料架</SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      <SidebarMenuItem>
                        <SidebarMenuButton>
                          <LibraryIcon {...icon} />
                          <span>全部资料</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                      <SidebarMenuItem>
                        <SidebarMenuButton>
                          <FolderIcon {...icon} />
                          <span>本机 Agent</span>
                        </SidebarMenuButton>
                        <SidebarMenuSub>
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton isActive>
                              <span>Cursor</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton>
                              <span>WorkBuddy</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        </SidebarMenuSub>
                      </SidebarMenuItem>
                      <SidebarMenuItem>
                        <SidebarMenuButton>
                          <FolderIcon {...icon} />
                          <span>网页 AI</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              </SidebarContent>
            </Sidebar>
            <SidebarInset className="h-full min-h-0 bg-background shadow-none">
              <ResizablePanelGroup orientation="horizontal" className="min-h-0">
                <ResizablePanel defaultSize="32%" minSize="22%">
                  <ScrollArea className="h-full">
                    <div className="flex flex-col gap-0.5 p-2">
                      <p className="px-2 py-1 text-xs text-muted-foreground">今天</p>
                      {conversations.map((item) => (
                        <button
                          key={item.title}
                          type="button"
                          className={`rounded-lg px-2.5 py-2 text-left shadow-none ${
                            item.selected ? 'bg-accent text-accent-foreground' : 'hover:bg-muted'
                          }`}
                        >
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm">{item.title}</span>
                            <span className="shrink-0 text-xs text-muted-foreground">{item.time}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {item.preview}
                          </span>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </ResizablePanel>
                <ResizableHandle />
                <ResizablePanel defaultSize="48%" minSize="28%">
                  <article className="detail h-full overflow-auto px-6 py-5">
                    <h3 className="text-xl font-medium">阅读区怎么排</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Cursor · 今天 14:06</p>
                    <div className="mt-6 flex flex-col gap-5">
                      <p className="max-w-prose rounded-lg bg-muted px-3 py-2 text-sm">
                        标题和正文要上下排，不要并排。
                      </p>
                      <div className="max-w-prose text-base leading-7">
                        <p>阅读区是一列。提问在上，回答在下，右侧只留提问提纲。</p>
                      </div>
                    </div>
                  </article>
                </ResizablePanel>
                <ResizableHandle />
                <ResizablePanel defaultSize="20%" minSize="14%">
                  <div className="flex h-full flex-col gap-1 p-3">
                    <p className="px-2 text-xs text-muted-foreground">提问</p>
                    <button
                      type="button"
                      className="rounded-lg bg-accent px-2 py-1.5 text-left text-sm"
                    >
                      1 标题和正文怎么排
                    </button>
                    <button
                      type="button"
                      className="rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-muted"
                    >
                      2 深色模式
                    </button>
                  </div>
                </ResizablePanel>
              </ResizablePanelGroup>
            </SidebarInset>
          </SidebarProvider>
        </section>
      </main>
    </div>
  )
}
