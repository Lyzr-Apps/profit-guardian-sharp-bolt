import { useState } from 'react'
import { callAIAgent, type NormalizedAgentResponse } from '@/utils/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Clock,
  Download,
  Filter,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  FileText,
  DollarSign,
  Package,
  Calendar,
  Loader2,
  Eye,
  XCircle
} from 'lucide-react'

// =============================================================================
// Agent IDs (from workflow.json)
// =============================================================================
const AGENT_IDS = {
  ORDER_ANALYSIS_MANAGER: '6981026332554bdca2ee23e8',
  MARGIN_SIMULATION: '6981020e32554bdca2ee23e2',
  ROUTING_OPTIMIZATION: '6981022c32554bdca2ee23e3',
  POLICY_COMPLIANCE: '6981024432554bdca2ee23e7',
  EROSION_DETECTION: '6981029e1232615655493944'
}

// =============================================================================
// TypeScript Interfaces (from actual test responses)
// =============================================================================

// Order Analysis Manager Response
interface ExecutionOption {
  option_id: string
  option_name: string
  net_margin: number
  margin_percentage: number
  is_compliant: boolean
  can_auto_execute: boolean
}

interface RecommendedOption {
  option_id: string
  option_name: string
  net_margin: number
  margin_percentage: number
  routing_summary: string
  compliance_status: string
}

interface EscalationDetails {
  required: boolean
  reason: string
  trade_offs: string
}

interface OrderAnalysisResult {
  order_id: string
  analysis_complete: boolean
  decision: string
  recommended_option: RecommendedOption
  all_options_comparison: ExecutionOption[]
  escalation_details: EscalationDetails
  summary: string
}

// Erosion Detection Response
interface ErosionPattern {
  pattern_id: string
  pattern_type: string
  description: string
  frequency: number
  total_cost_impact: number
  annualized_cost: number
  affected_lanes: string[]
  affected_customers: string[]
  severity: string
}

interface Recommendation {
  recommendation_id: string
  related_pattern_ids: string[]
  fix_type: string
  description: string
  estimated_annual_savings: number
  implementation_effort: string
  priority_score: number
}

interface ErosionSummary {
  total_erosion_cost: number
  potential_annual_savings: number
  top_priority_fix: string
}

interface AnalysisPeriod {
  start_date: string
  end_date: string
}

interface ErosionAnalysisResult {
  analysis_period: AnalysisPeriod
  erosion_patterns: ErosionPattern[]
  recommendations: Recommendation[]
  summary: ErosionSummary
}

// Mock order data for display
interface Order {
  order_id: string
  account: string
  skus: number
  ship_window: string
  status: string
  projected_margin: number
  margin_percentage: number
  urgency: 'low' | 'medium' | 'high'
}

// Decision Ledger Entry
interface DecisionRecord {
  order_id: string
  decision_date: string
  option_selected: string
  projected_margin: number
  realized_margin: number
  approver: string
  variance: number
}

// =============================================================================
// Mock Data
// =============================================================================
const MOCK_ORDERS: Order[] = [
  {
    order_id: 'ORD-12345',
    account: 'ABC Corp',
    skus: 8,
    ship_window: 'Jun 25-30',
    status: 'Pending Approval',
    projected_margin: 1280,
    margin_percentage: 21.41,
    urgency: 'medium'
  },
  {
    order_id: 'ORD-12346',
    account: 'XYZ Industries',
    skus: 12,
    ship_window: 'Jun 26-Jul 1',
    status: 'Auto-Execute',
    projected_margin: 2150,
    margin_percentage: 24.5,
    urgency: 'low'
  },
  {
    order_id: 'ORD-12347',
    account: 'Global Retail',
    skus: 5,
    ship_window: 'Jun 27-Jul 2',
    status: 'Below Floor',
    projected_margin: 890,
    margin_percentage: 14.2,
    urgency: 'high'
  },
  {
    order_id: 'ORD-12348',
    account: 'Tech Solutions',
    skus: 15,
    ship_window: 'Jun 28-Jul 3',
    status: 'Pending Review',
    projected_margin: 1650,
    margin_percentage: 19.8,
    urgency: 'medium'
  }
]

const MOCK_DECISIONS: DecisionRecord[] = [
  {
    order_id: 'ORD-12340',
    decision_date: '2024-06-20',
    option_selected: 'Consolidated LTL',
    projected_margin: 1215,
    realized_margin: 1198,
    approver: 'J. Smith',
    variance: -17
  },
  {
    order_id: 'ORD-12341',
    decision_date: '2024-06-21',
    option_selected: 'Standard FTL',
    projected_margin: 1020,
    realized_margin: 1045,
    approver: 'M. Johnson',
    variance: 25
  },
  {
    order_id: 'ORD-12342',
    decision_date: '2024-06-22',
    option_selected: 'Regional DC Parcel',
    projected_margin: 1350,
    realized_margin: 1320,
    approver: 'Auto',
    variance: -30
  }
]

// =============================================================================
// Component Definitions (all inline)
// =============================================================================

function KPICard({ title, value, subtitle, icon: Icon, trend }: {
  title: string
  value: string | number
  subtitle?: string
  icon: any
  trend?: 'up' | 'down' | 'neutral'
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
            {subtitle && (
              <div className="flex items-center gap-1 mt-2">
                {trend === 'up' && <TrendingUp className="h-4 w-4 text-green-600" />}
                {trend === 'down' && <TrendingDown className="h-4 w-4 text-red-600" />}
                <p className="text-sm text-gray-600">{subtitle}</p>
              </div>
            )}
          </div>
          <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center">
            <Icon className="h-6 w-6 text-blue-600" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, { color: string; icon: any }> = {
    'Auto-Execute': { color: 'bg-green-100 text-green-800', icon: CheckCircle },
    'Pending Approval': { color: 'bg-amber-100 text-amber-800', icon: Clock },
    'Pending Review': { color: 'bg-blue-100 text-blue-800', icon: Eye },
    'Below Floor': { color: 'bg-red-100 text-red-800', icon: AlertCircle }
  }

  const variant = variants[status] || { color: 'bg-gray-100 text-gray-800', icon: AlertCircle }
  const Icon = variant.icon

  return (
    <Badge className={`${variant.color} flex items-center gap-1`}>
      <Icon className="h-3 w-3" />
      {status}
    </Badge>
  )
}

function UrgencyIndicator({ urgency }: { urgency: 'low' | 'medium' | 'high' }) {
  const colors = {
    low: 'bg-gray-400',
    medium: 'bg-amber-400',
    high: 'bg-red-500'
  }

  return (
    <div className="flex items-center gap-1">
      <div className={`h-2 w-2 rounded-full ${colors[urgency]}`} />
      <span className="text-xs capitalize text-gray-600">{urgency}</span>
    </div>
  )
}

// =============================================================================
// Main Application Component
// =============================================================================
export default function Home() {
  const [activeScreen, setActiveScreen] = useState('dashboard')
  const [accountFilter, setAccountFilter] = useState('all')
  const [dateRange, setDateRange] = useState('promo-week')
  const [shadowMode, setShadowMode] = useState(false)

  // State for agent responses
  const [orderAnalysis, setOrderAnalysis] = useState<OrderAnalysisResult | null>(null)
  const [erosionAnalysis, setErosionAnalysis] = useState<ErosionAnalysisResult | null>(null)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [loadingErosion, setLoadingErosion] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [expandedOption, setExpandedOption] = useState<string | null>(null)

  // Analyze Orders Handler
  const handleAnalyzeOrders = async () => {
    setLoadingOrders(true)
    try {
      const result = await callAIAgent(
        'Analyze Order #12345 for Account ABC Corp during promo week. Generate execution options, calculate margins, validate against policies (18% floor, 5-day SLA), and recommend auto-execute or escalate decision.',
        AGENT_IDS.ORDER_ANALYSIS_MANAGER
      )

      if (result.success && result.response.status === 'success') {
        setOrderAnalysis(result.response.result as OrderAnalysisResult)
        setActiveScreen('approval-queue')
      }
    } catch (error) {
      console.error('Order analysis error:', error)
    } finally {
      setLoadingOrders(false)
    }
  }

  // Run Erosion Analysis Handler
  const handleRunErosionAnalysis = async () => {
    setLoadingErosion(true)
    try {
      const result = await callAIAgent(
        'Analyze last 90 days of orders for recurring cost patterns. Focus on: accessorial charges (liftgate, residential), lane inefficiencies (backhaul empty miles), and consolidation missed opportunities.',
        AGENT_IDS.EROSION_DETECTION
      )

      if (result.success && result.response.status === 'success') {
        setErosionAnalysis(result.response.result as ErosionAnalysisResult)
      }
    } catch (error) {
      console.error('Erosion analysis error:', error)
    } finally {
      setLoadingErosion(false)
    }
  }

  // =============================================================================
  // Screen 1: Dashboard
  // =============================================================================
  const DashboardScreen = () => (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Orders At/Above Floor"
          value="87%"
          subtitle="+5% vs last week"
          icon={CheckCircle}
          trend="up"
        />
        <KPICard
          title="Avoided Accessorial Spend"
          value="$32.5K"
          subtitle="This promo week"
          icon={DollarSign}
          trend="up"
        />
        <KPICard
          title="Pending Approvals"
          value="12"
          subtitle="3 urgent"
          icon={Clock}
        />
        <KPICard
          title="Margin Variance"
          value="+2.3%"
          subtitle="Projected vs realized"
          icon={TrendingUp}
          trend="up"
        />
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Label>Account</Label>
              <Select value={accountFilter} onValueChange={setAccountFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Accounts</SelectItem>
                  <SelectItem value="abc-corp">ABC Corp</SelectItem>
                  <SelectItem value="xyz-industries">XYZ Industries</SelectItem>
                  <SelectItem value="global-retail">Global Retail</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Label>Date Range</Label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="promo-week">Promo Week</SelectItem>
                  <SelectItem value="last-7-days">Last 7 Days</SelectItem>
                  <SelectItem value="last-30-days">Last 30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Label>Status</Label>
              <Select defaultValue="all">
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending Approval</SelectItem>
                  <SelectItem value="auto-execute">Auto-Execute</SelectItem>
                  <SelectItem value="below-floor">Below Floor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="ml-auto flex gap-2">
              <Button
                onClick={handleAnalyzeOrders}
                disabled={loadingOrders}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {loadingOrders ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing...</>
                ) : (
                  <><BarChart3 className="h-4 w-4 mr-2" /> Analyze Orders</>
                )}
              </Button>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" /> Export Report
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Orders Overview</CardTitle>
          <CardDescription>Real-time profitability enforcement status</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>SKUs</TableHead>
                <TableHead>Ship Window</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Projected Margin</TableHead>
                <TableHead>Urgency</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_ORDERS.map((order) => (
                <TableRow
                  key={order.order_id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => {
                    setSelectedOrder(order)
                    setActiveScreen('approval-queue')
                  }}
                >
                  <TableCell className="font-mono text-sm">{order.order_id}</TableCell>
                  <TableCell className="font-medium">{order.account}</TableCell>
                  <TableCell>{order.skus}</TableCell>
                  <TableCell className="text-sm text-gray-600">{order.ship_window}</TableCell>
                  <TableCell>
                    <StatusBadge status={order.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-col items-end">
                      <span className="font-semibold">${order.projected_margin.toLocaleString()}</span>
                      <span className={`text-sm ${order.margin_percentage >= 18 ? 'text-green-600' : 'text-red-600'}`}>
                        {order.margin_percentage.toFixed(1)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <UrgencyIndicator urgency={order.urgency} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )

  // =============================================================================
  // Screen 2: Approval Queue
  // =============================================================================
  const ApprovalQueueScreen = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Approval Queue</h2>
          <p className="text-gray-600">Review execution options and approve routing decisions</p>
        </div>
        <Button variant="outline" onClick={() => setActiveScreen('dashboard')}>
          Back to Dashboard
        </Button>
      </div>

      {orderAnalysis ? (
        <div className="space-y-6">
          {/* Order Summary Card */}
          <Card className="border-2 border-blue-200">
            <CardHeader className="bg-blue-50">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Order #{orderAnalysis.order_id}</CardTitle>
                  <CardDescription className="mt-1">{orderAnalysis.summary}</CardDescription>
                </div>
                <Badge className={orderAnalysis.decision === 'auto_execute' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}>
                  {orderAnalysis.decision === 'auto_execute' ? 'Auto-Execute Ready' : 'Needs Approval'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {/* Recommended Option */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-green-900">Recommended Option</h3>
                  <Badge className="bg-green-600 text-white">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    {orderAnalysis.recommended_option.compliance_status}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-gray-900 mb-2">
                  {orderAnalysis.recommended_option.option_name}
                </p>
                <p className="text-sm text-gray-700 mb-3">
                  {orderAnalysis.recommended_option.routing_summary}
                </p>
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-xs text-gray-600">Net Margin</span>
                    <p className="text-lg font-bold text-green-700">
                      ${orderAnalysis.recommended_option.net_margin.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-600">Margin %</span>
                    <p className="text-lg font-bold text-green-700">
                      {orderAnalysis.recommended_option.margin_percentage.toFixed(2)}%
                    </p>
                  </div>
                </div>
              </div>

              {/* All Options Comparison */}
              <h3 className="font-semibold text-gray-900 mb-3">All Execution Options</h3>
              <div className="space-y-3">
                {orderAnalysis.all_options_comparison.map((option) => (
                  <div
                    key={option.option_id}
                    className={`border rounded-lg p-4 ${
                      option.option_id === orderAnalysis.recommended_option.option_id
                        ? 'border-green-300 bg-green-50'
                        : option.is_compliant
                        ? 'border-gray-200 bg-white'
                        : 'border-red-300 bg-red-50'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-gray-900">{option.option_name}</h4>
                          {option.option_id === orderAnalysis.recommended_option.option_id && (
                            <Badge className="bg-blue-100 text-blue-800 text-xs">Recommended</Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-600">Option ID: {option.option_id}</p>
                      </div>
                      <button
                        onClick={() => setExpandedOption(expandedOption === option.option_id ? null : option.option_id)}
                        className="text-gray-500 hover:text-gray-700"
                      >
                        {expandedOption === option.option_id ? (
                          <ChevronUp className="h-5 w-5" />
                        ) : (
                          <ChevronDown className="h-5 w-5" />
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                      <div>
                        <span className="text-xs text-gray-600">Net Margin</span>
                        <p className={`font-semibold ${option.net_margin >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                          ${option.net_margin.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-600">Margin %</span>
                        <p className={`font-semibold ${option.margin_percentage >= 18 ? 'text-green-700' : 'text-red-700'}`}>
                          {option.margin_percentage.toFixed(2)}%
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-600">Compliant</span>
                        <p className="font-semibold">
                          {option.is_compliant ? (
                            <Badge className="bg-green-100 text-green-800">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Yes
                            </Badge>
                          ) : (
                            <Badge className="bg-red-100 text-red-800">
                              <XCircle className="h-3 w-3 mr-1" />
                              No
                            </Badge>
                          )}
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-600">Can Auto-Execute</span>
                        <p className="font-semibold">
                          {option.can_auto_execute ? (
                            <Badge className="bg-blue-100 text-blue-800">Yes</Badge>
                          ) : (
                            <Badge className="bg-gray-100 text-gray-800">No</Badge>
                          )}
                        </p>
                      </div>
                    </div>

                    {expandedOption === option.option_id && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <h5 className="text-sm font-semibold text-gray-900 mb-2">Routing Details</h5>
                            <div className="text-sm text-gray-700 space-y-1">
                              <p>Mode: <span className="font-medium">LTL/FTL/Parcel</span></p>
                              <p>Transit: <span className="font-medium">3-5 days</span></p>
                              <p>Carrier: <span className="font-medium">TBD</span></p>
                            </div>
                          </div>
                          <div>
                            <h5 className="text-sm font-semibold text-gray-900 mb-2">Cost Breakdown</h5>
                            <div className="text-sm text-gray-700 space-y-1">
                              <p>Base Rate: <span className="font-medium">$XXX</span></p>
                              <p>Accessorials: <span className="font-medium">$XXX</span></p>
                              <p>Total CTS: <span className="font-medium">$XXX</span></p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Escalation Details */}
              {orderAnalysis.escalation_details && (
                <div className={`mt-4 p-4 rounded-lg ${
                  orderAnalysis.escalation_details.required
                    ? 'bg-amber-50 border border-amber-200'
                    : 'bg-blue-50 border border-blue-200'
                }`}>
                  <div className="flex items-start gap-2">
                    {orderAnalysis.escalation_details.required ? (
                      <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                    ) : (
                      <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        {orderAnalysis.escalation_details.required ? 'Escalation Required' : 'No Escalation Needed'}
                      </h4>
                      <p className="text-sm text-gray-700 mb-2">{orderAnalysis.escalation_details.reason}</p>
                      {orderAnalysis.escalation_details.trade_offs && (
                        <p className="text-xs text-gray-600">{orderAnalysis.escalation_details.trade_offs}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Approval Form */}
              <div className="mt-6 pt-6 border-t">
                <h3 className="font-semibold text-gray-900 mb-4">Decision</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label>Select Option</Label>
                    <Select defaultValue={orderAnalysis.recommended_option.option_id}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {orderAnalysis.all_options_comparison.map((opt) => (
                          <SelectItem key={opt.option_id} value={opt.option_id}>
                            {opt.option_name} (${opt.net_margin})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Reason Code</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select reason" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="margin-priority">Margin Priority</SelectItem>
                        <SelectItem value="sla-priority">SLA Priority</SelectItem>
                        <SelectItem value="customer-request">Customer Request</SelectItem>
                        <SelectItem value="capacity-constraint">Capacity Constraint</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve & Execute
                  </Button>
                  <Button variant="destructive">
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                  <Button variant="outline">
                    Save for Review
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Analysis Available</h3>
            <p className="text-gray-600 mb-4">Run order analysis from the Dashboard to see execution options</p>
            <Button onClick={() => setActiveScreen('dashboard')}>
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )

  // =============================================================================
  // Screen 3: Analytics
  // =============================================================================
  const AnalyticsScreen = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analytics</h2>
          <p className="text-gray-600">Cost erosion patterns and structural recommendations</p>
        </div>
        <Button
          onClick={handleRunErosionAnalysis}
          disabled={loadingErosion}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {loadingErosion ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Running Analysis...</>
          ) : (
            <><BarChart3 className="h-4 w-4 mr-2" /> Run Erosion Analysis</>
          )}
        </Button>
      </div>

      {erosionAnalysis ? (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg bg-red-100 flex items-center justify-center">
                    <TrendingDown className="h-6 w-6 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Erosion Cost</p>
                    <p className="text-2xl font-bold text-red-700">
                      ${erosionAnalysis.summary.total_erosion_cost.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">Last 90 days</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg bg-green-100 flex items-center justify-center">
                    <DollarSign className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Potential Annual Savings</p>
                    <p className="text-2xl font-bold text-green-700">
                      ${erosionAnalysis.summary.potential_annual_savings.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">If fixes implemented</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center">
                    <AlertTriangle className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Patterns Detected</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {erosionAnalysis.erosion_patterns.length}
                    </p>
                    <p className="text-xs text-gray-500">Requiring attention</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Analysis Period */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>Analysis Period: {erosionAnalysis.analysis_period.start_date} to {erosionAnalysis.analysis_period.end_date}</span>
              </div>
            </CardContent>
          </Card>

          {/* Erosion Patterns */}
          <Card>
            <CardHeader>
              <CardTitle>Erosion Patterns</CardTitle>
              <CardDescription>Recurring cost patterns impacting profitability</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-4">
                  {erosionAnalysis.erosion_patterns.map((pattern) => (
                    <div
                      key={pattern.pattern_id}
                      className={`border rounded-lg p-4 ${
                        pattern.severity === 'critical' ? 'border-red-300 bg-red-50' :
                        pattern.severity === 'high' ? 'border-amber-300 bg-amber-50' :
                        'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-gray-900">{pattern.description}</h4>
                            <Badge className={
                              pattern.severity === 'critical' ? 'bg-red-600 text-white' :
                              pattern.severity === 'high' ? 'bg-amber-600 text-white' :
                              pattern.severity === 'medium' ? 'bg-yellow-600 text-white' :
                              'bg-gray-600 text-white'
                            }>
                              {pattern.severity}
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-600">Pattern ID: {pattern.pattern_id} • Type: {pattern.pattern_type}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                        <div>
                          <span className="text-xs text-gray-600">Frequency</span>
                          <p className="font-semibold text-gray-900">{pattern.frequency} occurrences</p>
                        </div>
                        <div>
                          <span className="text-xs text-gray-600">Total Impact</span>
                          <p className="font-semibold text-red-700">${pattern.total_cost_impact.toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-xs text-gray-600">Annualized Cost</span>
                          <p className="font-semibold text-red-700">${pattern.annualized_cost.toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-xs text-gray-600">Affected Lanes</span>
                          <p className="font-semibold text-gray-900">{pattern.affected_lanes.length} lanes</p>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t">
                        <div className="flex flex-wrap gap-2">
                          <span className="text-xs text-gray-600">Lanes:</span>
                          {pattern.affected_lanes.slice(0, 3).map((lane) => (
                            <Badge key={lane} variant="outline" className="text-xs">{lane}</Badge>
                          ))}
                          {pattern.affected_lanes.length > 3 && (
                            <Badge variant="outline" className="text-xs">+{pattern.affected_lanes.length - 3} more</Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <span className="text-xs text-gray-600">Customers:</span>
                          {pattern.affected_customers.map((customer) => (
                            <Badge key={customer} variant="outline" className="text-xs">{customer}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>Structural Fix Recommendations</CardTitle>
              <CardDescription>Prioritized actions to eliminate erosion patterns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {erosionAnalysis.recommendations.map((rec) => (
                  <div key={rec.recommendation_id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-gray-900">{rec.description}</h4>
                          <Badge className="bg-blue-100 text-blue-800">Priority: {rec.priority_score}</Badge>
                        </div>
                        <p className="text-xs text-gray-600">Recommendation ID: {rec.recommendation_id}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <span className="text-xs text-gray-600">Fix Type</span>
                        <p className="font-medium text-gray-900 capitalize">{rec.fix_type.replace('_', ' ')}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-600">Annual Savings</span>
                        <p className="font-semibold text-green-700">${rec.estimated_annual_savings.toLocaleString()}</p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-600">Implementation Effort</span>
                        <Badge variant="outline" className="capitalize">{rec.implementation_effort}</Badge>
                      </div>
                      <div>
                        <span className="text-xs text-gray-600">Related Patterns</span>
                        <p className="font-medium text-gray-900">{rec.related_pattern_ids.length} patterns</p>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t">
                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs text-gray-600">Addresses patterns:</span>
                        {rec.related_pattern_ids.map((pid) => (
                          <Badge key={pid} variant="outline" className="text-xs">{pid}</Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Priority Fix */}
          <Card className="border-2 border-green-300 bg-green-50">
            <CardHeader>
              <CardTitle className="text-green-900">Top Priority Fix</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-900">{erosionAnalysis.summary.top_priority_fix}</p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Analysis Results</h3>
            <p className="text-gray-600 mb-4">Click the button above to run erosion detection analysis</p>
          </CardContent>
        </Card>
      )}
    </div>
  )

  // =============================================================================
  // Screen 4: Decision Ledger
  // =============================================================================
  const DecisionLedgerScreen = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Decision Ledger</h2>
          <p className="text-gray-600">Historical decision log and variance tracking</p>
        </div>
        <Button variant="outline">
          <Download className="h-4 w-4 mr-2" /> Export Ledger
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historical Decisions</CardTitle>
          <CardDescription>Track projected vs realized margins</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Decision Date</TableHead>
                <TableHead>Option Selected</TableHead>
                <TableHead className="text-right">Projected Margin</TableHead>
                <TableHead className="text-right">Realized Margin</TableHead>
                <TableHead className="text-right">Variance</TableHead>
                <TableHead>Approver</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_DECISIONS.map((decision) => (
                <TableRow key={decision.order_id}>
                  <TableCell className="font-mono text-sm">{decision.order_id}</TableCell>
                  <TableCell className="text-sm">{decision.decision_date}</TableCell>
                  <TableCell className="font-medium">{decision.option_selected}</TableCell>
                  <TableCell className="text-right font-semibold">
                    ${decision.projected_margin.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    ${decision.realized_margin.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={`font-semibold ${decision.variance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {decision.variance >= 0 ? '+' : ''}{decision.variance}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{decision.approver}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Variance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-600 mb-2">Average Variance</p>
            <p className="text-2xl font-bold text-gray-900">-0.7%</p>
            <p className="text-xs text-gray-500">Across all decisions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-600 mb-2">Auto-Execute Rate</p>
            <p className="text-2xl font-bold text-green-700">76%</p>
            <p className="text-xs text-gray-500">No manual approval needed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-600 mb-2">Compliance Rate</p>
            <p className="text-2xl font-bold text-blue-700">94%</p>
            <p className="text-xs text-gray-500">Within policy bounds</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )

  // =============================================================================
  // Main Layout with Navigation
  // =============================================================================
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center">
                <Package className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Promo Week Profitability</h1>
                <p className="text-sm text-gray-600">Enforcement System</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label className="text-sm text-gray-600">Mode:</Label>
                <button
                  onClick={() => setShadowMode(!shadowMode)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    shadowMode
                      ? 'bg-gray-200 text-gray-700'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {shadowMode ? 'Shadow' : 'Live'}
                </button>
              </div>
              <Separator orientation="vertical" className="h-8" />
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>Promo Week: Jun 25 - Jul 1</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Left Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-73px)]">
          <nav className="p-4 space-y-1">
            <button
              onClick={() => setActiveScreen('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeScreen === 'dashboard'
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <BarChart3 className="h-5 w-5" />
              Dashboard
            </button>
            <button
              onClick={() => setActiveScreen('approval-queue')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeScreen === 'approval-queue'
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Clock className="h-5 w-5" />
              Approval Queue
              {orderAnalysis && (
                <Badge className="ml-auto bg-amber-100 text-amber-800">1</Badge>
              )}
            </button>
            <button
              onClick={() => setActiveScreen('analytics')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeScreen === 'analytics'
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <TrendingUp className="h-5 w-5" />
              Analytics
            </button>
            <button
              onClick={() => setActiveScreen('decision-ledger')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeScreen === 'decision-ledger'
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <FileText className="h-5 w-5" />
              Decision Ledger
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {activeScreen === 'dashboard' && <DashboardScreen />}
          {activeScreen === 'approval-queue' && <ApprovalQueueScreen />}
          {activeScreen === 'analytics' && <AnalyticsScreen />}
          {activeScreen === 'decision-ledger' && <DecisionLedgerScreen />}
        </main>
      </div>
    </div>
  )
}
