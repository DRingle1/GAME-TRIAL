using System;
using System.Collections;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace PetWorld
{
    public static class MultiplayerServer
    {
        private const int MaxPlayers = 6;
        private static readonly Dictionary<string, int> EggCosts = new Dictionary<string, int>
        {
            { "Обычный", 800 }, { "Необычный", 4500 }, { "Редкий", 10000 },
            { "Сверхредкий", 13000 }, { "Эпический", 30000 }, { "Легендарный", 100000 },
            { "Мифический", 500000 }, { "Космический", 1200000 }, { "Токсический", 3000000 }
        };
        private static readonly object Gate = new object();
        private static readonly object JsonGate = new object();
        private static readonly ConcurrentDictionary<string, Peer> Peers = new ConcurrentDictionary<string, Peer>();
        private static readonly JavaScriptSerializer Json = new JavaScriptSerializer();
        private static readonly int SharedSeed = new Random().Next(1, Int32.MaxValue);
        private static readonly long SharedEpochMs = DateTime.UtcNow.Ticks / TimeSpan.TicksPerMillisecond;
        private static readonly Dictionary<int, SharedBoss> SharedBosses = new Dictionary<int, SharedBoss>();
        private static long LastBossSpawnSlot;
        private static string Root;

        private sealed class Peer
        {
            public string Id;
            public string Name;
            public string Room;
            public string World;
            public double X;
            public double Y;
            public double Z;
            public double Yaw;
            public double Power;
            public long LastUpdate;
            public string EggId;
            public string EggRarity;
            public int EggCost;
            public double EggAsk;
            public long LastBossHit;
            public WebSocket Socket;
            public readonly SemaphoreSlim SendLock = new SemaphoreSlim(1, 1);
        }

        private sealed class SharedBoss
        {
            public int Id;
            public string Name;
            public string World;
            public double MaxHp;
            public double Hp;
            public double SpawnChance;
            public int Coins;
            public int Diamonds;
            public int Crystals;
            public int Essence;
            public int Xp;
            public bool Active;
            public double X;
            public double Y;
            public double Z;
            public readonly Dictionary<string, double> Contributors = new Dictionary<string, double>();
        }


        public static void Start(string root, string prefix)
        {
            Root = Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            var listener = new HttpListener();
            listener.Prefixes.Add(prefix);
            listener.Start();
            Console.WriteLine("Listening at " + prefix);

            while (listener.IsListening)
            {
                try
                {
                    var context = listener.GetContext();
                    Task.Run(() => HandleRequest(context));
                }
                catch (HttpListenerException)
                {
                    if (!listener.IsListening) break;
                    throw;
                }
                catch (ObjectDisposedException)
                {
                    break;
                }
            }
        }

        private static async Task HandleRequest(HttpListenerContext context)
        {
            try
            {
                if (context.Request.IsWebSocketRequest && context.Request.Url.AbsolutePath == "/multiplayer")
                {
                    await HandleSocket(context);
                    return;
                }

                if (context.Request.HttpMethod != "GET" && context.Request.HttpMethod != "HEAD")
                {
                    context.Response.StatusCode = 405;
                    return;
                }

                var relative = Uri.UnescapeDataString(context.Request.Url.AbsolutePath.TrimStart('/'));
                if (String.IsNullOrWhiteSpace(relative)) relative = "index.html";
                relative = relative.Replace('/', Path.DirectorySeparatorChar);
                var file = Path.GetFullPath(Path.Combine(Root, relative));
                if (!file.StartsWith(Root, StringComparison.OrdinalIgnoreCase))
                {
                    context.Response.StatusCode = 403;
                    return;
                }
                if (!File.Exists(file))
                {
                    context.Response.StatusCode = 404;
                    return;
                }

                context.Response.ContentType = ContentType(Path.GetExtension(file));
                context.Response.Headers["Cache-Control"] = "no-cache";
                var bytes = File.ReadAllBytes(file);
                context.Response.ContentLength64 = bytes.Length;
                if (context.Request.HttpMethod == "GET")
                    context.Response.OutputStream.Write(bytes, 0, bytes.Length);
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine("Request failed: " + ex.Message);
                try { context.Response.StatusCode = 500; } catch { }
            }
            finally
            {
                try { context.Response.Close(); } catch { }
            }
        }

        private static string ContentType(string extension)
        {
            switch ((extension ?? "").ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js": return "text/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".png": return "image/png";
                case ".jpg":
                case ".jpeg": return "image/jpeg";
                case ".svg": return "image/svg+xml";
                default: return "application/octet-stream";
            }
        }

        private static async Task HandleSocket(HttpListenerContext context)
        {
            var socketContext = await context.AcceptWebSocketAsync(null);
            var peer = new Peer
            {
                Id = Guid.NewGuid().ToString("N").Substring(0, 8),
                Name = "Игрок",
                Room = NormalizeRoom(context.Request.QueryString["room"]),
                World = "surface",
                Socket = socketContext.WebSocket
            };

            lock (Gate)
            {
                if (Peers.Values.Count(existing => existing.Room == peer.Room) < MaxPlayers)
                    Peers[peer.Id] = peer;
                else
                    peer.Id = null;
            }

            if (peer.Id == null)
            {
                await Send(peer, new Dictionary<string, object> { { "type", "full" }, { "room", peer.Room }, { "maxPlayers", MaxPlayers } });
                await CloseSocket(peer.Socket, WebSocketCloseStatus.PolicyViolation, "server-full");
                return;
            }

            Console.WriteLine("Player joined: " + peer.Id);
            await Send(peer, new Dictionary<string, object>
            {
                { "type", "welcome" },
                { "id", peer.Id },
                { "room", peer.Room },
                { "players", Snapshot(peer.Room) },
                { "topPlayers", LeaderboardSnapshot() },
                { "count", Peers.Values.Count(existing => existing.Room == peer.Room) },
                { "maxPlayers", MaxPlayers },
                { "sharedWorld", SharedWorldSnapshot() }
            });
            await Broadcast(peer.Room);

            var buffer = new byte[2048];
            try
            {
                while (peer.Socket.State == WebSocketState.Open)
                {
                    using (var message = new MemoryStream())
                    {
                        WebSocketReceiveResult result;
                        do
                        {
                            result = await peer.Socket.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);
                            if (result.MessageType == WebSocketMessageType.Close)
                            {
                                await CloseSocket(peer.Socket, WebSocketCloseStatus.NormalClosure, "closed");
                                return;
                            }
                            if (result.MessageType != WebSocketMessageType.Text || message.Length + result.Count > 4096)
                                throw new InvalidDataException("Invalid multiplayer message.");
                            message.Write(buffer, 0, result.Count);
                        } while (!result.EndOfMessage);

                        object parsed;
                        lock (JsonGate)
                            parsed = Json.DeserializeObject(Encoding.UTF8.GetString(message.ToArray()));
                        var data = parsed as Dictionary<string, object>;
                        if (data == null) continue;
                        var type = Convert.ToString(Get(data, "type"));
                        if (type == "state")
                        {
                            if (!AcceptState(peer, data)) continue;
                            if (TrySpawnSharedBoss()) await BroadcastSharedWorld();
                            await Broadcast(peer.Room);
                        }
                        else if (type == "boss-register")
                        {
                            RegisterSharedBosses(Get(data, "bosses"));
                            await BroadcastSharedWorld();
                        }
                        else if (type == "boss-hit")
                        {
                            var rewards = ApplySharedBossHit(peer, data);
                            await BroadcastSharedWorld();
                            foreach (var reward in rewards)
                                await Send(reward.Key, reward.Value);
                        }
                        else if (type == "egg-start")
                        {
                            var egg = StartEggParcel(peer, data);
                            if (egg != null)
                            {
                                await Send(peer, new Dictionary<string, object> { { "type", "egg-started" }, { "egg", egg } });
                                await Broadcast(peer.Room);
                            }
                        }
                        else if (type == "egg-transfer")
                        {
                            var transfer = TransferEggParcel(peer, Convert.ToString(Get(data, "eggId")));
                            if (transfer != null)
                            {
                                await Send(peer, transfer.BuyerMessage);
                                await Send(transfer.Seller, transfer.SellerMessage);
                                await Broadcast(peer.Room);
                            }
                        }
                        else if (type == "egg-delivered")
                        {
                            var eggId = Convert.ToString(Get(data, "eggId"));
                            lock (Gate)
                            {
                                if (peer.EggId == eggId) ClearEgg(peer);
                            }
                            await Broadcast(peer.Room);
                        }
                    }
                }
            }
            catch (WebSocketException) { }
            catch (IOException) { }
            catch (InvalidDataException ex) { Console.WriteLine("Rejected player message: " + ex.Message); }
            catch (Exception ex) { Console.WriteLine("Player disconnected: " + ex.Message); }
            finally
            {
                Peer removed;
                if (Peers.TryRemove(peer.Id, out removed))
                {
                    Console.WriteLine("Player left: " + peer.Id);
                    Broadcast(removed.Room).GetAwaiter().GetResult();
                }
                peer.Socket.Dispose();
            }
        }

        private static object Get(Dictionary<string, object> data, string key)
        {
            object value;
            return data.TryGetValue(key, out value) ? value : null;
        }

        private static bool AcceptState(Peer peer, Dictionary<string, object> data)
        {
            double x, y, z, yaw, power;
            if (!TryNumber(Get(data, "x"), out x) ||
                !TryNumber(Get(data, "y"), out y) ||
                !TryNumber(Get(data, "z"), out z) ||
                !TryNumber(Get(data, "yaw"), out yaw) ||
                Math.Abs(x) > 10000 || Math.Abs(y) > 10000 || Math.Abs(z) > 10000)
                return false;
            if (!TryNumber(Get(data, "power"), out power)) power = 0;

            var now = DateTime.UtcNow.Ticks;
            if (peer.LastUpdate != 0 && now - peer.LastUpdate < TimeSpan.FromMilliseconds(40).Ticks)
                return false;
            var world = Convert.ToString(Get(data, "world"));
            var name = Convert.ToString(Get(data, "name")) ?? "Игрок";
            name = new string(name.Where(c => !Char.IsControl(c) && c != '<' && c != '>').Take(18).ToArray()).Trim();
            lock (Gate)
            {
                peer.LastUpdate = now;
                peer.X = x;
                peer.Y = y;
                peer.Z = z;
                peer.Yaw = yaw;
                peer.Power = Math.Max(0, Math.Min(power, 1000000000));
                peer.World = world == "mine" || world == "star" || world == "garden" ? world : "surface";
                peer.Name = String.IsNullOrWhiteSpace(name) ? "Игрок" : name;
            }
            return true;
        }

        private static bool TryNumber(object value, out double result)
        {
            try
            {
                result = Convert.ToDouble(value);
                return !Double.IsNaN(result) && !Double.IsInfinity(result);
            }
            catch
            {
                result = 0;
                return false;
            }
        }

        private static void RegisterSharedBosses(object rawBosses)
        {
            var entries = rawBosses as IEnumerable;
            if (entries == null) return;
            lock (Gate)
            {
                if (SharedBosses.Count > 0) return;
                foreach (var raw in entries)
                {
                    var data = raw as Dictionary<string, object>;
                    if (data == null) continue;
                    double idValue, maxHp, chance, coins, diamonds, crystals, essence, xp;
                    if (!TryNumber(Get(data, "id"), out idValue) ||
                        !TryNumber(Get(data, "maxHp"), out maxHp) ||
                        !TryNumber(Get(data, "spawnChance"), out chance) ||
                        !TryNumber(Get(data, "coins"), out coins) ||
                        !TryNumber(Get(data, "diamonds"), out diamonds) ||
                        !TryNumber(Get(data, "crystals"), out crystals) ||
                        !TryNumber(Get(data, "essence"), out essence) ||
                        !TryNumber(Get(data, "xp"), out xp) ||
                        maxHp <= 0 || idValue < 0 || idValue > 1000)
                        continue;
                    var world = Convert.ToString(Get(data, "world"));
                    if (world != "mine" && world != "star") world = "surface";
                    var name = Convert.ToString(Get(data, "name"));
                    if (String.IsNullOrWhiteSpace(name)) continue;
                    var id = (int)idValue;
                    if (SharedBosses.ContainsKey(id)) continue;
                    SharedBosses[id] = new SharedBoss
                    {
                        Id = id,
                        Name = name,
                        World = world,
                        MaxHp = Math.Min(maxHp, 10000000),
                        Hp = Math.Min(maxHp, 10000000),
                        SpawnChance = Math.Max(0, Math.Min(chance, 100)),
                        Coins = (int)Math.Max(0, Math.Min(coins, 100000000)),
                        Diamonds = (int)Math.Max(0, Math.Min(diamonds, 100000)),
                        Crystals = 1,
                        Essence = 2,
                        Xp = (int)Math.Max(0, Math.Min(xp, 100000000)),
                        Active = false
                    };
                }
            }
        }

        private static bool TrySpawnSharedBoss()
        {
            lock (Gate)
            {
                if (SharedBosses.Count == 0) return false;
                var now = DateTime.UtcNow.Ticks / TimeSpan.TicksPerMillisecond;
                var slot = (now - SharedEpochMs) / 30000;
                if (slot <= LastBossSpawnSlot) return false;
                LastBossSpawnSlot = slot;
                var candidates = SharedBosses.Values.Where(b =>
                {
                    if (b.Active || b.SpawnChance <= 0) return false;
                    var cap = b.World == "star" ? 1 : b.World == "mine" ? 3 : 4;
                    return SharedBosses.Values.Count(other => other.Active && other.World == b.World) < cap;
                }).ToArray();
                var total = candidates.Sum(b => b.SpawnChance);
                if (total <= 0) return false;
                var random = new Random(unchecked(SharedSeed ^ (int)slot * 7919));
                var roll = random.NextDouble() * total;
                var chosen = candidates[candidates.Length - 1];
                foreach (var candidate in candidates)
                {
                    roll -= candidate.SpawnChance;
                    if (roll <= 0) { chosen = candidate; break; }
                }
                if (chosen.World == "mine")
                {
                    chosen.X = -22 + random.NextDouble() * 116;
                    chosen.Y = -7.7;
                    chosen.Z = 48 + random.NextDouble() * 112;
                }
                else if (chosen.World == "star")
                {
                    var angle = random.NextDouble() * Math.PI * 2;
                    var radius = 25 + random.NextDouble() * 27;
                    chosen.X = 480 + Math.Cos(angle) * radius;
                    chosen.Y = 0;
                    chosen.Z = 480 + Math.Sin(angle) * radius;
                }
                else
                {
                    var angle = random.NextDouble() * Math.PI * 2;
                    var radius = 108 + random.NextDouble() * 48;
                    chosen.X = Math.Cos(angle) * radius;
                    chosen.Y = 0;
                    chosen.Z = Math.Sin(angle) * radius;
                }
                chosen.Hp = chosen.MaxHp;
                chosen.Active = true;
                chosen.Contributors.Clear();
                return true;
            }
        }

        private static List<KeyValuePair<Peer, object>> ApplySharedBossHit(Peer peer, Dictionary<string, object> data)
        {
            var rewards = new List<KeyValuePair<Peer, object>>();
            double idValue, damage;
            if (!TryNumber(Get(data, "bossId"), out idValue) ||
                !TryNumber(Get(data, "damage"), out damage) ||
                idValue < 0 || idValue > 1000 || damage <= 0 || damage > 10000)
                return rewards;
            lock (Gate)
            {
                SharedBoss boss;
                if (!SharedBosses.TryGetValue((int)idValue, out boss) || !boss.Active || boss.World != peer.World)
                    return rewards;
                var now = DateTime.UtcNow.Ticks;
                if (peer.LastBossHit != 0 && now - peer.LastBossHit < TimeSpan.FromMilliseconds(70).Ticks)
                    return rewards;
                var dx = peer.X - boss.X;
                var dz = peer.Z - boss.Z;
                if (dx * dx + dz * dz > 25 * 25) return rewards;
                peer.LastBossHit = now;
                var applied = Math.Min(damage, boss.Hp);
                boss.Hp = Math.Max(0, boss.Hp - applied);
                double contribution;
                boss.Contributors.TryGetValue(peer.Id, out contribution);
                boss.Contributors[peer.Id] = contribution + applied;
                if (boss.Hp > 0) return rewards;
                var totalDamage = boss.Contributors.Values.Sum();
                var coins = AllocateShares(boss.Coins, boss.Contributors);
                var diamonds = AllocateShares(boss.Diamonds, boss.Contributors);
                var crystals = AllocateShares(boss.Crystals, boss.Contributors);
                var essence = AllocateShares(boss.Essence, boss.Contributors);
                var xp = AllocateShares(boss.Xp, boss.Contributors);
                foreach (var entry in boss.Contributors)
                {
                    Peer recipient;
                    if (!Peers.TryGetValue(entry.Key, out recipient)) continue;
                    rewards.Add(new KeyValuePair<Peer, object>(recipient, new Dictionary<string, object>
                    {
                        { "type", "boss-reward" }, { "bossId", boss.Id },
                        { "damagePercent", totalDamage > 0 ? entry.Value / totalDamage * 100 : 0 },
                        { "coins", coins[entry.Key] }, { "diamonds", diamonds[entry.Key] },
                        { "crystals", crystals[entry.Key] }, { "essence", essence[entry.Key] },
                        { "xp", xp[entry.Key] }
                    }));
                }
                boss.Active = false;
                boss.Hp = 0;
                boss.Contributors.Clear();
            }
            return rewards;
        }

        private static Dictionary<string, int> AllocateShares(int total, Dictionary<string, double> weights)
        {
            var result = new Dictionary<string, int>();
            var weightTotal = weights.Values.Sum();
            if (total <= 0 || weightTotal <= 0)
            {
                foreach (var id in weights.Keys) result[id] = 0;
                return result;
            }
            var remainders = new List<KeyValuePair<string, double>>();
            var assigned = 0;
            foreach (var entry in weights)
            {
                var exact = total * entry.Value / weightTotal;
                var value = (int)Math.Floor(exact);
                result[entry.Key] = value;
                assigned += value;
                remainders.Add(new KeyValuePair<string, double>(entry.Key, exact - value));
            }
            foreach (var entry in remainders.OrderByDescending(x => x.Value).Take(Math.Max(0, total - assigned)))
                result[entry.Key]++;
            return result;
        }

        private static object SharedWorldSnapshot()
        {
            lock (Gate)
            {
                return new Dictionary<string, object>
                {
                    { "seed", SharedSeed },
                    { "epoch", SharedEpochMs },
                    { "bosses", SharedBosses.Values.OrderBy(b => b.Id).Select(b => (object)new Dictionary<string, object>
                    {
                        { "id", b.Id }, { "name", b.Name }, { "world", b.World },
                        { "maxHp", b.MaxHp }, { "hp", b.Hp }, { "active", b.Active },
                        { "x", b.X }, { "y", b.Y }, { "z", b.Z }
                    }).ToArray() }
                };
            }
        }

        private static async Task BroadcastSharedWorld()
        {
            object snapshot = SharedWorldSnapshot();
            var payload = new Dictionary<string, object> { { "type", "shared-world" }, { "sharedWorld", snapshot } };
            string serialized;
            lock (JsonGate) serialized = Json.Serialize(payload);
            var bytes = Encoding.UTF8.GetBytes(serialized);
            var sends = Peers.Values.Select(p => SendBytes(p, bytes)).ToArray();
            await Task.WhenAll(sends);
        }

        private static string NormalizeRoom(string value)
        {
            int room;
            return Int32.TryParse(value, out room) && room >= 1 && room <= 5
                ? room.ToString()
                : "1";
        }

        private sealed class EggTransfer
        {
            public Peer Seller;
            public object BuyerMessage;
            public object SellerMessage;
        }

        private static object StartEggParcel(Peer peer, Dictionary<string, object> data)
        {
            var rarity = Convert.ToString(Get(data, "rarity"));
            int cost;
            if (String.IsNullOrEmpty(rarity) || !EggCosts.TryGetValue(rarity, out cost))
                return null;

            lock (Gate)
            {
                if (!String.IsNullOrEmpty(peer.EggId)) return null;
                peer.EggId = Guid.NewGuid().ToString("N");
                peer.EggRarity = rarity;
                peer.EggCost = cost;
                peer.EggAsk = Math.Ceiling(cost * 1.25);
                return EggPayload(peer);
            }
        }

        private static EggTransfer TransferEggParcel(Peer buyer, string eggId)
        {
            if (String.IsNullOrEmpty(eggId)) return null;
            lock (Gate)
            {
                if (!String.IsNullOrEmpty(buyer.EggId)) return null;
                var seller = Peers.Values.FirstOrDefault(p => p != buyer && p.Room == buyer.Room && p.EggId == eggId);
                if (seller == null || seller.World != buyer.World) return null;
                var dx = seller.X - buyer.X;
                var dz = seller.Z - buyer.Z;
                if (dx * dx + dz * dz > 3.8 * 3.8) return null;

                var paid = seller.EggAsk;
                var rarity = seller.EggRarity;
                var baseCost = seller.EggCost;
                buyer.EggId = seller.EggId;
                buyer.EggRarity = rarity;
                buyer.EggCost = baseCost;
                buyer.EggAsk = Math.Ceiling(paid * 1.25);
                ClearEgg(seller);

                return new EggTransfer
                {
                    Seller = seller,
                    BuyerMessage = new Dictionary<string, object>
                    {
                        { "type", "egg-transfer-bought" }, { "eggId", buyer.EggId },
                        { "rarity", rarity }, { "baseCost", baseCost }, { "paid", paid }, { "nextAsk", buyer.EggAsk }
                    },
                    SellerMessage = new Dictionary<string, object>
                    {
                        { "type", "egg-transfer-sold" }, { "eggId", eggId }, { "amount", paid }, { "buyer", buyer.Id }
                    }
                };
            }
        }

        private static Dictionary<string, object> EggPayload(Peer peer)
        {
            return new Dictionary<string, object>
            {
                { "id", peer.EggId }, { "rarity", peer.EggRarity },
                { "baseCost", peer.EggCost }, { "ask", peer.EggAsk }
            };
        }

        private static void ClearEgg(Peer peer)
        {
            peer.EggId = null;
            peer.EggRarity = null;
            peer.EggCost = 0;
            peer.EggAsk = 0;
        }

        private static object[] Snapshot(string room)
        {
            lock (Gate)
            {
                return Peers.Values.Where(p => p.Room == room).Select(p => (object)new Dictionary<string, object>
                {
                    { "id", p.Id }, { "name", p.Name }, { "room", p.Room }, { "world", p.World },
                    { "x", p.X }, { "y", p.Y }, { "z", p.Z }, { "yaw", p.Yaw },
                    { "egg", String.IsNullOrEmpty(p.EggId) ? null : EggPayload(p) }
                }).ToArray();
            }
        }

        private static object[] LeaderboardSnapshot()
        {
            lock (Gate)
            {
                return Peers.Values.Where(p => p.Power > 0).OrderByDescending(p => p.Power).Take(50)
                    .Select(p => (object)new Dictionary<string, object>
                    {
                        { "id", p.Id }, { "name", p.Name }, { "room", p.Room }, { "power", p.Power }
                    }).ToArray();
            }
        }

        private static async Task Broadcast(string room)
        {
            string payload;
            lock (JsonGate)
            {
                payload = Json.Serialize(new Dictionary<string, object>
                {
                    { "type", "players" },
                    { "room", room },
                    { "players", Snapshot(room) },
                    { "topPlayers", LeaderboardSnapshot() },
                    { "count", Peers.Values.Count(p => p.Room == room) },
                    { "maxPlayers", MaxPlayers }
                });
            }
            var bytes = Encoding.UTF8.GetBytes(payload);
            var sends = Peers.Values.Where(p => p.Room == room).Select(p => SendBytes(p, bytes)).ToArray();
            await Task.WhenAll(sends);
        }

        private static async Task Send(Peer peer, object payload)
        {
            string serialized;
            lock (JsonGate) serialized = Json.Serialize(payload);
            await SendBytes(peer, Encoding.UTF8.GetBytes(serialized));
        }

        private static async Task SendBytes(Peer peer, byte[] bytes)
        {
            await peer.SendLock.WaitAsync();
            try
            {
                if (peer.Socket.State == WebSocketState.Open)
                    await peer.Socket.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, true, CancellationToken.None);
            }
            catch (WebSocketException) { }
            finally
            {
                peer.SendLock.Release();
            }
        }

        private static async Task CloseSocket(WebSocket socket, WebSocketCloseStatus status, string reason)
        {
            if (socket.State == WebSocketState.Open || socket.State == WebSocketState.CloseReceived)
            {
                try { await socket.CloseAsync(status, reason, CancellationToken.None); }
                catch (WebSocketException) { }
            }
        }
    }
}
