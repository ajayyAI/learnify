import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Progress } from '@learnify/design-system/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@learnify/design-system/components/ui/table';
import { cn } from '@learnify/design-system/lib/utils';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  DollarSign,
  TrendingUp,
  Users,
} from 'lucide-react';

const stats = [
  {
    name: 'Total Students',
    value: '2,100',
    change: '+15%',
    trend: 'up',
    icon: Users,
  },
  {
    name: 'Active Courses',
    value: '48',
    change: '+12%',
    trend: 'up',
    icon: BookOpen,
  },
  {
    name: 'Total Revenue',
    value: '$89,400',
    change: '+23%',
    trend: 'up',
    icon: DollarSign,
  },
  {
    name: 'Course Completion',
    value: '89%',
    change: '-4%',
    trend: 'down',
    icon: TrendingUp,
  },
];

const recentActivity = [
  {
    user: {
      name: 'Sarah Wilson',
      image: '/placeholder-avatar.jpg',
    },
    action: 'Completed',
    course: 'Advanced React Development',
    time: '2 hours ago',
    status: 'success',
  },
  {
    user: {
      name: 'Michael Brown',
      image: '/placeholder-avatar.jpg',
    },
    action: 'Enrolled',
    course: 'UI/UX Design Fundamentals',
    time: '4 hours ago',
    status: 'info',
  },
  {
    user: {
      name: 'Emma Davis',
      image: '/placeholder-avatar.jpg',
    },
    action: 'Submitted',
    course: 'JavaScript Basics',
    time: '5 hours ago',
    status: 'warning',
  },
];

const popularCourses = [
  {
    name: 'Web Development Bootcamp',
    instructor: 'John Doe',
    enrolled: 450,
    completion: 85,
    revenue: '$45,000',
  },
  {
    name: 'UI/UX Design Masterclass',
    instructor: 'Sarah Smith',
    enrolled: 380,
    completion: 78,
    revenue: '$38,000',
  },
  {
    name: 'Data Science Fundamentals',
    instructor: 'Mike Johnson',
    enrolled: 320,
    completion: 72,
    revenue: '$32,000',
  },
];

const upcomingEvents = [
  {
    title: 'React Workshop',
    date: 'Jan 5, 2024',
    time: '2:00 PM',
    attendees: 45,
  },
  {
    title: 'Python Masterclass',
    date: 'Jan 8, 2024',
    time: '3:30 PM',
    attendees: 32,
  },
  {
    title: 'Design Systems Workshop',
    date: 'Jan 10, 2024',
    time: '1:00 PM',
    attendees: 28,
  },
];

export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bold text-4xl tracking-tight">Dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Welcome back! Here's what's happening with your platform today.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.name} className="relative overflow-hidden">
            <div className="relative z-10 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-muted-foreground text-sm">
                    {stat.name}
                  </p>
                  <p className="mt-2 font-semibold text-3xl">{stat.value}</p>
                </div>
                <div className="rounded-full bg-orange-500/10 p-3">
                  <stat.icon className="h-5 w-5 text-orange-500" />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1">
                {stat.trend === 'up' ? (
                  <ArrowUpRight className="h-4 w-4 text-success" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-destructive" />
                )}
                <span
                  className={cn('font-medium text-sm', {
                    'text-success': stat.trend === 'up',
                    'text-destructive': stat.trend === 'down',
                  })}
                >
                  {stat.change}
                </span>
                <span className="text-muted-foreground text-sm">
                  {' '}
                  vs last month
                </span>
              </div>
            </div>
            {/* Decorative gradient */}
            <div className="-z-10 absolute top-0 right-0 h-24 w-24 rounded-full bg-orange-500/10 blur-2xl" />
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="col-span-full lg:col-span-4">
          <div className="flex items-center justify-between border-b p-6">
            <div>
              <h2 className="font-semibold text-lg">Recent Activity</h2>
              <p className="text-muted-foreground text-sm">
                Latest actions from students
              </p>
            </div>
            <Button variant="outline" size="sm">
              View All
            </Button>
          </div>
          <div className="p-6">
            <Table>
              <TableBody>
                {recentActivity.map((activity, i) => (
                  <TableRow key={i}>
                    <TableCell className="py-3">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage
                            src={activity.user.image}
                            alt={activity.user.name}
                          />
                          <AvatarFallback>
                            {activity.user.name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {activity.user.name}
                          </span>
                          <span className="flex items-center gap-2 text-muted-foreground text-sm">
                            <Badge
                              variant={
                                activity.status === 'success'
                                  ? 'secondary'
                                  : activity.status === 'warning'
                                    ? 'destructive'
                                    : 'default'
                              }
                              className="px-1 py-0"
                            >
                              {activity.action}
                            </Badge>
                            {activity.course}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground text-sm">
                      {activity.time}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Card className="col-span-full lg:col-span-3">
          <div className="flex items-center justify-between border-b p-6">
            <div>
              <h2 className="font-semibold text-lg">Upcoming Events</h2>
              <p className="text-muted-foreground text-sm">
                Scheduled workshops and classes
              </p>
            </div>
            <Button variant="outline" size="sm">
              View Calendar
            </Button>
          </div>
          <div className="p-6">
            <div className="space-y-6">
              {upcomingEvents.map((event, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="rounded-lg bg-orange-500/10 p-2">
                    <Calendar className="h-4 w-4 text-orange-500" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="font-medium">{event.title}</p>
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <span>{event.date}</span>
                      <span>•</span>
                      <span>{event.time}</span>
                      <span>•</span>
                      <span>{event.attendees} attendees</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="col-span-full">
          <div className="flex items-center justify-between border-b p-6">
            <div>
              <h2 className="font-semibold text-lg">Popular Courses</h2>
              <p className="text-muted-foreground text-sm">
                Top performing courses by revenue
              </p>
            </div>
            <Button variant="outline" size="sm">
              View All Courses
            </Button>
          </div>
          <div className="p-6">
            <div className="grid gap-6 md:grid-cols-3">
              {popularCourses.map((course, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{course.name}</span>
                    <span className="font-medium text-orange-500 text-sm">
                      {course.revenue}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-sm">
                    by {course.instructor}
                  </p>
                  <div className="flex items-center gap-2 text-muted-foreground text-sm">
                    <span>{course.enrolled} students</span>
                    <span>•</span>
                    <span>{course.completion}% completion</span>
                  </div>
                  <Progress value={course.completion} className="h-2" />
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
