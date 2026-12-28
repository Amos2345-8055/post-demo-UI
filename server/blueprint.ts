import type { BlueprintFile } from '../src/types.ts';

export function getLaravelBlueprints(): BlueprintFile[] {
  return [
    {
      id: 'git-commands',
      title: 'Git Branch & Artisan Workflow',
      path: 'terminal',
      language: 'bash',
      category: 'Commands',
      summary: 'Beginner-safe commands to create a separate branch, back up data, run migrations, and verify tests.',
      code: `# 1. Always work on a separate branch
git checkout -b feature/task-03-post-hierarchy

# 2. Back up your MySQL database before running migrations
mysqldump -u your_user -p greenheap_hrm > backup_before_task03.sql

# 3. Create migration, request, and test files
php artisan make:migration add_hierarchy_to_posts_table
php artisan make:migration create_post_department_table
php artisan make:request StorePostRequest
php artisan make:request UpdatePostRequest
php artisan make:test PostHierarchyTest

# 4. Run migrations safely (never use migrate:fresh on real data!)
php artisan migrate

# 5. Syntax lint & run tests
find app routes database -name "*.php" -exec php -l {} \\;
php artisan test --filter=PostHierarchyTest`,
    },
    {
      id: 'migration-posts',
      title: 'Migration: Extend posts Table Safely',
      path: 'database/migrations/2026_12_28_000001_add_hierarchy_to_posts_table.php',
      language: 'php',
      category: 'Migration',
      summary: 'Adds parent_id, level (1–4), and status without touching existing employees.post_id references.',
      code: `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            if (!Schema::hasColumn('posts', 'company_id')) {
                $table->foreignId('company_id')->nullable()->after('id')->constrained('companies');
            }
            if (!Schema::hasColumn('posts', 'parent_id')) {
                $table->foreignId('parent_id')
                    ->nullable()
                    ->after('name')
                    ->constrained('posts')
                    ->nullOnDelete();
            }
            if (!Schema::hasColumn('posts', 'level')) {
                $table->unsignedTinyInteger('level')->default(1)->after('parent_id');
            }
            if (!Schema::hasColumn('posts', 'status')) {
                $table->enum('status', ['active', 'inactive'])->default('active')->after('level');
            }

            $table->unique(['company_id', 'name'], 'posts_company_name_unique');
            $table->index(['company_id', 'parent_id', 'level'], 'posts_hierarchy_idx');
        });

        // Backfill existing posts safely as Level 1 root designations
        DB::table('posts')->whereNull('level')->update(['level' => 1]);
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->dropUnique('posts_company_name_unique');
            $table->dropIndex('posts_hierarchy_idx');
            if (Schema::hasColumn('posts', 'parent_id')) {
                $table->dropConstrainedForeignId('parent_id');
            }
            if (Schema::hasColumn('posts', 'level')) {
                $table->dropColumn('level');
            }
            if (Schema::hasColumn('posts', 'status')) {
                $table->dropColumn('status');
            }
        });
    }
};`,
    },
    {
      id: 'migration-pivot',
      title: 'Migration: post_department Pivot Table',
      path: 'database/migrations/2026_12_28_000002_create_post_department_table.php',
      language: 'php',
      category: 'Migration',
      summary: 'Enables mapping one company-wide post to multiple departments with composite uniqueness, and preserves existing department links.',
      code: `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('post_department', function (Blueprint $table) {
            $table->foreignId('post_id')->constrained('posts')->cascadeOnDelete();
            $table->foreignId('department_id')->constrained('departments')->cascadeOnDelete();
            $table->timestamps();

            // Prevents duplicate mappings for the same post & department
            $table->primary(['post_id', 'department_id']);
        });

        // Preserve any legacy posts.department_id assignments before deprecating that column
        if (Schema::hasColumn('posts', 'department_id')) {
            $rows = DB::table('posts')
                ->whereNotNull('department_id')
                ->select('id as post_id', 'department_id')
                ->get();

            foreach ($rows as $row) {
                DB::table('post_department')->insertOrIgnore([
                    'post_id' => $row->post_id,
                    'department_id' => $row->department_id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('post_department');
    }
};`,
    },
    {
      id: 'model-post',
      title: 'Model: Post.php with Hierarchy Guard',
      path: 'app/Models/Post.php',
      language: 'php',
      category: 'Model',
      summary: 'Self-referencing parent/children relationships, department reuse pivot, employee link, cycle check, and automatic level recalculation.',
      code: `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Database\\Eloquent\\Relations\\BelongsTo;
use Illuminate\\Database\\Eloquent\\Relations\\BelongsToMany;
use Illuminate\\Database\\Eloquent\\Relations\\HasMany;

class Post extends Model
{
    public const MAX_LEVEL = 4;

    protected $fillable = [
        'company_id',
        'name',
        'code',
        'parent_id',
        'level',
        'status',
        'description',
    ];

    protected $casts = [
        'level' => 'integer',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('name');
    }

    public function childrenRecursive(): HasMany
    {
        return $this->children()->with(['childrenRecursive', 'departments:id,name,code']);
    }

    public function departments(): BelongsToMany
    {
        return $this->belongsToMany(Department::class, 'post_department')
            ->withTimestamps();
    }

    public function employees(): HasMany
    {
        return $this->hasMany(Employee::class, 'post_id');
    }

    public function isDescendantOf(int $potentialAncestorId): bool
    {
        $cursor = $this->parent;
        $visited = [$this->id];

        while ($cursor) {
            if ($cursor->id === $potentialAncestorId) {
                return true;
            }
            if (in_array($cursor->id, $visited, true)) {
                return true;
            }
            $visited[] = $cursor->id;
            $cursor = $cursor->parent;
        }
        return false;
    }

    public function maxSubtreeDepth(): int
    {
        $children = $this->children()->get();
        if ($children->isEmpty()) {
            return 0;
        }
        return 1 + $children->max(fn (Post $child) => $child->maxSubtreeDepth());
    }

    public function recalculateSubtreeLevels(): void
    {
        foreach ($this->children()->get() as $child) {
            $child->level = $this->level + 1;
            $child->saveQuietly();
            $child->recalculateSubtreeLevels();
        }
    }
}`,
    },
    {
      id: 'request-post',
      title: 'FormRequest: Post Validation Rules',
      path: 'app/Http/Requests/SavePostRequest.php',
      language: 'php',
      category: 'Validation',
      summary: 'Prevents duplicates, cross-company parents, circular links, invalid levels (>4), and cross-company department mappings.',
      code: `<?php

namespace App\\Http\\Requests;

use App\\Models\\Department;
use App\\Models\\Post;
use Illuminate\\Foundation\\Http\\FormRequest;
use Illuminate\\Validation\\Rule;
use Illuminate\\Validation\\Validator;

class SavePostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Wire to your existing policy/permission check
    }

    public function rules(): array
    {
        $post = $this->route('post');
        $companyId = $this->integer('company_id');

        return [
            'company_id' => ['required', 'integer', 'exists:companies,id'],
            'name' => [
                'required',
                'string',
                'min:2',
                'max:80',
                Rule::unique('posts', 'name')
                    ->where(fn ($q) => $q->where('company_id', $companyId))
                    ->ignore($post?->id),
            ],
            'parent_id' => ['nullable', 'integer', 'exists:posts,id'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'description' => ['nullable', 'string', 'max:320'],
            'department_ids' => ['array'],
            'department_ids.*' => ['integer', 'distinct', 'exists:departments,id'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            /** @var Post|null $current */
            $current = $this->route('post');
            $companyId = $this->integer('company_id');
            $parentId = $this->filled('parent_id') ? $this->integer('parent_id') : null;

            if ($parentId !== null) {
                $parent = Post::find($parentId);

                if ($current && $parentId === $current->id) {
                    $v->errors()->add('parent_id', 'A post cannot be its own parent.');
                    return;
                }
                if ($parent && $parent->company_id !== $companyId) {
                    $v->errors()->add('parent_id', 'Parent post must belong to the same company.');
                    return;
                }
                if ($current && $parent && $parent->isDescendantOf($current->id)) {
                    $v->errors()->add('parent_id', 'Circular parent-child relationships are not allowed.');
                    return;
                }
                if ($parent) {
                    $newLevel = $parent->level + 1;
                    $subtreeDepth = $current ? $current->maxSubtreeDepth() : 0;
                    if ($newLevel + $subtreeDepth > Post::MAX_LEVEL) {
                        $v->errors()->add(
                            'parent_id',
                            'Hierarchy cannot exceed ' . Post::MAX_LEVEL . ' levels.'
                        );
                    }
                }
            }

            $departmentIds = $this->input('department_ids', []);
            if (!empty($departmentIds)) {
                $foreignCount = Department::whereIn('id', $departmentIds)
                    ->where('company_id', '!=', $companyId)
                    ->count();
                if ($foreignCount > 0) {
                    $v->errors()->add('department_ids', 'All mapped departments must belong to the same company.');
                }
            }
        });
    }
}`,
    },
    {
      id: 'controller-post',
      title: 'Controller: PostController.php',
      path: 'app/Http/Controllers/Api/PostController.php',
      language: 'php',
      category: 'Controller',
      summary: 'Atomic transactions for creating/updating posts, auto-calculating level server-side, syncing departments, and safe deletion.',
      code: `<?php

namespace App\\Http\\Controllers\\Api;

use App\\Http\\Controllers\\Controller;
use App\\Http\\Requests\\SavePostRequest;
use App\\Models\\Post;
use Illuminate\\Http\\JsonResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\DB;

class PostController extends Controller
{
    public function tree(Request $request): JsonResponse
    {
        $companyId = $request->integer('company_id');

        $roots = Post::with(['childrenRecursive', 'departments:id,name,code'])
            ->withCount('employees')
            ->where('company_id', $companyId)
            ->whereNull('parent_id')
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $roots]);
    }

    public function store(SavePostRequest $request): JsonResponse
    {
        $post = DB::transaction(function () use ($request) {
            $data = $request->validated();
            $parentLevel = !empty($data['parent_id'])
                ? Post::whereKey($data['parent_id'])->value('level')
                : 0;

            $post = Post::create([
                'company_id' => $data['company_id'],
                'name' => trim($data['name']),
                'parent_id' => $data['parent_id'] ?? null,
                'level' => $parentLevel + 1, // Always calculated server-side
                'status' => $data['status'],
                'description' => $data['description'] ?? null,
            ]);

            if (array_key_exists('department_ids', $data)) {
                $post->departments()->sync(array_unique($data['department_ids']));
            }

            return $post->load(['parent:id,name,level', 'departments:id,name,code']);
        });

        return response()->json(['data' => $post], 201);
    }

    public function update(SavePostRequest $request, Post $post): JsonResponse
    {
        $updated = DB::transaction(function () use ($request, $post) {
            $data = $request->validated();

            if ((int) $data['company_id'] !== $post->company_id) {
                abort_if(
                    $post->children()->exists() || $post->employees()->exists() || $post->departments()->exists(),
                    422,
                    'Cannot change company while post has children, mappings, or assigned employees.'
                );
            }

            $parentLevel = !empty($data['parent_id'])
                ? Post::whereKey($data['parent_id'])->value('level')
                : 0;

            $post->update([
                'company_id' => $data['company_id'],
                'name' => trim($data['name']),
                'parent_id' => $data['parent_id'] ?? null,
                'level' => $parentLevel + 1,
                'status' => $data['status'],
                'description' => $data['description'] ?? null,
            ]);

            $post->recalculateSubtreeLevels();

            if (array_key_exists('department_ids', $data)) {
                $post->departments()->sync(array_unique($data['department_ids']));
            }

            return $post->load(['parent:id,name,level', 'departments:id,name,code']);
        });

        return response()->json(['data' => $updated]);
    }

    public function destroy(Post $post): JsonResponse
    {
        if ($post->children()->exists()) {
            return response()->json([
                'message' => 'Cannot delete a post that has child posts.',
            ], 422);
        }
        if ($post->employees()->exists()) {
            return response()->json([
                'message' => 'Cannot delete a post assigned to employees. Set status to inactive instead.',
            ], 422);
        }

        $post->departments()->detach();
        $post->delete();

        return response()->json(['deleted' => true]);
    }
}`,
    },
    {
      id: 'routes-api',
      title: 'Routes: routes/api.php',
      path: 'routes/api.php',
      language: 'php',
      category: 'Routes',
      summary: 'REST API routes for listing, tree rendering, creating, updating, mapping departments, and deleting posts.',
      code: `<?php

use App\\Http\\Controllers\\Api\\PostController;
use Illuminate\\Support\\Facades\\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('posts/tree', [PostController::class, 'tree']);
    Route::apiResource('posts', PostController::class);
    Route::put('posts/{post}/departments', [PostController::class, 'syncDepartments']);
});`,
    },
    {
      id: 'flutter-model',
      title: 'Flutter Model: PostModel (Optional Update)',
      path: 'lib/models/post_model.dart',
      language: 'dart',
      category: 'Flutter',
      summary: 'Backward-compatible Dart model reading parent_id, level, status, and mapped departments only where mobile depends on posts.',
      code: `class PostModel {
  final int id;
  final int companyId;
  final String name;
  final int? parentId;
  final int level;
  final String status;
  final List<int> departmentIds;

  const PostModel({
    required this.id,
    required this.companyId,
    required this.name,
    this.parentId,
    required this.level,
    required this.status,
    required this.departmentIds,
  });

  factory PostModel.fromJson(Map<String, dynamic> json) {
    final departments = (json['departments'] as List<dynamic>? ?? []);
    return PostModel(
      id: json['id'] as int,
      companyId: json['company_id'] as int,
      name: json['name'] as String,
      parentId: json['parent_id'] as int?,
      level: (json['level'] as num?)?.toInt() ?? 1,
      status: json['status'] as String? ?? 'active',
      departmentIds: departments.map((d) => d['id'] as int).toList(),
    );
  }
}`,
    },
  ];
}
